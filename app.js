import { Evolve, paint, points, ease } from './shapes.js?v=3';

const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Sound, made from oscillators and noise
let ac = null, out = null, noise = null, soundOn = false;
function startAudio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createDynamicsCompressor();
    out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ac.resume();
}
function tone(from, to, len, vol, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len * 0.6);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len);
}
function hiss(len, vol, freq, type = 'highpass') {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = noise;
  f.type = type;
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random());
  s.stop(t + len);
}
const voices = {
  kick: () => { tone(150, 42, 0.38, 1); hiss(0.02, 0.25, 2000); },
  snare: () => { tone(220, 130, 0.14, 0.5, 'triangle'); hiss(0.2, 0.55, 1500); },
  hat: () => hiss(0.06, 0.28, 8000),
  tom1: () => tone(230, 120, 0.34, 0.7),
  tom2: () => tone(180, 92, 0.4, 0.75),
  floor: () => tone(125, 60, 0.5, 0.85),
  crash: () => hiss(1.5, 0.4, 5000),
  ride: () => { hiss(0.5, 0.16, 7500); tone(620, 610, 0.35, 0.06, 'square'); }
};

// Name letters
const letters = [];
$$('.line').forEach(line => {
  const w = line.dataset.word;
  line.textContent = '';
  [...w].forEach(ch => {
    const s = document.createElement('span');
    s.textContent = ch;
    s.style.setProperty('--i', letters.length);
    line.append(s);
    letters.push(s);
  });
});
const lines = $$('.line').map(l => [...l.children]);
function pulse(line, i) {
  const s = lines[line][i % lines[line].length];
  s.classList.add('hit');
  setTimeout(() => s.classList.remove('hit'), 110);
}

// Kit
let kit = null, count = 0;
function strike(name) {
  kit?.hit(name);
  if (soundOn) voices[name]?.();
  count++;
  if (!still) pulse(name === 'kick' ? 1 : name === 'snare' ? 2 : 0, count);
  ripple(name);
}
import('./kit.js?v=3')
  .then(m => { kit = m.makeKit($('#kit'), n => { if (!userTouched) enableSound(true); strike(n); }); })
  .catch(e => console.warn('3D kit not available', e));

const keys = { a: 'hat', s: 'snare', d: 'kick', f: 'tom1', j: 'tom2', k: 'floor', l: 'crash' };
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.('input')) return;
  const n = keys[e.key.toLowerCase()];
  if (!n) return;
  if (!userTouched) enableSound(true);
  strike(n);
});

// Interests the stage evolves through
const interests = [
  ['AI', 'Studying computer science at the University of Toronto. I build tools that spot misinformation.', 'AI / Student'],
  ['Drums', 'Drumming since 2016. Trinity Grade 4, school bands and weekend rock shows.'],
  ['Cars', 'Led a team of five in F1 in Schools India, and engineered the car.'],
  ['Motorbikes', 'Aspiring biker. The bike is still a plan.'],
  ['GPUs', 'Learning to write GPU kernels in Triton on my own card.']
];
let at = 0, auto = !still, sinceEvolve = 0, want = -1;
const chips = interests.map(([n, , label = n], i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.textContent = label;
  b.setAttribute('aria-pressed', i === 0);
  b.onclick = () => { want = i; auto = false; };
  $('#chips').append(b);
  return b;
});
function evolveTo(i) {
  if (!kit?.show(interests[i][0])) return false;
  at = i;
  sinceEvolve = 0;
  chips.forEach((c, k) => c.setAttribute('aria-pressed', k === i));
  $('#story').textContent = interests[i][1];
  return true;
}

// Sequencer
const rows = [
  ['Hat', 'hat', [0, 2, 4, 6, 8, 10, 12, 14]],
  ['Snare', 'snare', [4, 12]],
  ['Kick', 'kick', [0, 6, 8, 11]],
  ['Tom', 'tom2', [14, 15]]
];
const pattern = rows.map(r => Array.from({ length: 16 }, (_, i) => r[2].includes(i)));
const cells = rows.map((r, y) => {
  const row = document.createElement('div');
  row.className = 'row';
  const name = document.createElement('span');
  name.textContent = r[0];
  row.append(name);
  const list = pattern[y].map((on, x) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell';
    b.setAttribute('aria-label', `${r[0]}, step ${x + 1}`);
    b.setAttribute('aria-pressed', on);
    b.onclick = () => {
      pattern[y][x] = !pattern[y][x];
      b.setAttribute('aria-pressed', pattern[y][x]);
      if (pattern[y][x] && !playing) strike(r[1]);
    };
    row.append(b);
    return b;
  });
  $('#grid').append(row);
  return list;
});
let playing = false, step = 0, next = 0, timer = 0, userTouched = false;
function tick() {
  if (!playing) return;
  cells.forEach((row, y) => {
    row[(step + 15) % 16].classList.remove('now');
    row[step].classList.add('now');
    if (pattern[y][step] && (soundOn || heroSeen)) strike(rows[y][1]);
  });
  step = (step + 1) % 16;
  next += 60000 / +$('#bpm').value / 4;
  if (next < performance.now() - 200) next = performance.now();
  timer = setTimeout(tick, Math.max(0, next - performance.now()));
}
function setPlaying(on) {
  playing = on;
  clearTimeout(timer);
  $('#play').textContent = on ? 'Stop groove' : 'Play groove';
  if (on) { next = performance.now(); tick(); }
  else cells.flat().forEach(c => c.classList.remove('now'));
}
function enableSound(on) {
  userTouched = true;
  if (on) startAudio();
  soundOn = on;
  $('#sound').textContent = on ? 'Turn sound off' : 'Turn sound on';
  $('#sound').setAttribute('aria-pressed', on);
}
$('#play').onclick = () => setPlaying(!playing);
$('#sound').onclick = () => enableSound(!soundOn);
$('#bpm').oninput = e => { $('#bpmOut').textContent = e.target.value; };
document.addEventListener('visibilitychange', () => { if (document.hidden && playing && soundOn) setPlaying(false); });
let heroSeen = true;
new IntersectionObserver(e => { heroSeen = e[0].isIntersecting; }).observe($('#top'));
if (!still) setTimeout(() => { if (!playing) setPlaying(true); }, 1400);

// Waveform under the about text, moved by drum hits
const waveC = $('#wave'), wx = waveC.getContext('2d');
let energy = 0.35;
let beat = 0;
function ripple(n) { beat = 1; energy = Math.min(1, energy + (n === 'kick' ? 0.35 : 0.15)); }
const visible = new Set();
const watch = new IntersectionObserver(es => es.forEach(e => {
  e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
  e.target.classList.toggle('in-view', e.isIntersecting);
}), { rootMargin: '40px' });
watch.observe(waveC);
const waves = [
  (u, t) => Math.sin(u * 31 + t * 1.6) * Math.sin(u * 7.3 - t * 0.7) * Math.sin(u * Math.PI) + 0.3 * Math.sin(u * 83 + t * 3.1),
  (u, t) => Math.exp(-((u * 8 + t * 0.8) % 1) * 5) * (Math.floor(u * 8 + t * 0.8) % 2 ? 1 : 0.62),
  (u, t) => ((u * (14 + 10 * u) + t * 2) % 1) * (0.3 + 0.75 * u),
  (u, t) => 0.12 + Math.exp(-Math.pow((((u * 5 - t * 0.5) % 1) + 1) % 1 - 0.5, 2) * 420) + 0.6 * Math.exp(-Math.pow(((u * 7 + t * 0.7) % 1) - 0.5, 2) * 600)
];
function drawWave(t) {
  const r = Math.min(devicePixelRatio, 2), w = waveC.clientWidth, h = waveC.clientHeight;
  if (waveC.width !== w * r) { waveC.width = w * r; waveC.height = h * r; }
  wx.setTransform(r, 0, 0, r, 0, 0);
  wx.clearRect(0, 0, w, h);
  energy += (0.35 - energy) * 0.03;
  wx.fillStyle = '#0b3328';
  for (let x = 0; x < w; x += 7) {
    const u = x / w;
    // speech, drum hits, an engine and firing neurons, each fading into the next
    const m = (t / 4.5) % 4, k = Math.floor(m), mix = clamp((m - k - 0.65) / 0.35);
    const a = waves[k](u, t) * (1 - mix) + waves[(k + 1) % 4](u, t) * mix;
    const b = Math.max(3, Math.abs(a) * h * 0.85 * energy * 1.25);
    wx.fillRect(x, h - b, 4, b);
  }
}

// The photo breaks into dots, becomes an interest, then comes back
const face = $('#face'), faceImg = $('img', face), faceC = $('canvas', face), fx = faceC.getContext('2d');
const faceList = ['AI', 'Cap', 'Drums', 'Cars', 'Motorbikes', 'GPUs'];
const FN = 2400;
let facePx = null, faceT = 0, faceI = 0;
function readFace() {
  const k = document.createElement('canvas');
  k.width = k.height = 120;
  const c = k.getContext('2d');
  c.drawImage(faceImg, 0, 0, 120, 120);
  const d = c.getImageData(0, 0, 120, 120).data;
  // a sunflower layout fills the round frame evenly
  facePx = Array.from({ length: FN }, (_, i) => {
    const r = 0.5 * Math.sqrt((i + 0.5) / FN), a = i * 2.39996, x = Math.cos(a) * r, y = Math.sin(a) * r;
    const o = (Math.floor((y + 0.5) * 119) * 120 + Math.floor((x + 0.5) * 119)) * 4;
    return [x, y, `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`];
  }).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
}
if (faceImg.complete) readFace(); else faceImg.onload = readFace;
watch.observe(face);
face.onclick = () => { if (!still && (faceT < 5 || faceT > 11)) faceT = 5; };
function drawFace(dt) {
  if (!facePx || still) return;
  faceT += dt;
  if (faceT > 11.6) { faceT = 0; faceI = (faceI + 1) % faceList.length; }
  const e = faceT - 5;
  faceC.style.opacity = e < 0 ? 0 : Math.min(1, e * 4, (6.6 - e) * 3);
  if (e < 0) return;
  const r = Math.min(devicePixelRatio, 2), w = face.clientWidth;
  if (faceC.width !== Math.round(w * r)) faceC.width = faceC.height = Math.round(w * r);
  fx.setTransform(r, 0, 0, r, 0, 0);
  fx.fillStyle = '#eef2ec';
  fx.fillRect(0, 0, w, w);
  const to = points(faceList[faceI], FN), dot = w / 110;
  for (let i = 0; i < FN; i++) {
    const p = facePx[i], q = to[i], lag = ((i * 0.618) % 1) * 0.5;
    const m = ease(clamp((e - 0.5 - lag) / 1.1)) * (1 - ease(clamp((e - 4 - lag) / 1.1)));
    const swirl = Math.sin(m * Math.PI) * 0.14;
    const x = p[0] + (q[0] * 0.86 - p[0]) * m - p[1] * swirl, y = p[1] + (q[1] * 0.86 - p[1]) * m + p[0] * swirl;
    fx.fillStyle = p[2];
    fx.beginPath();
    fx.arc(w / 2 + x * w, w / 2 + y * w, dot * (1 - m * 0.45), 0, 7);
    fx.fill();
  }
}

// About text lights up word by word
const big = $('#bigText');
big.innerHTML = big.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
const words = $$('span', big);

// The chart plays as an equaliser first, then settles on the real scores
async function settle() {
  const f = $$('#chart .fill');
  if (!still) for (let n = 0; n < 9; n++) {
    f.forEach(b => { b.style.transition = 'transform .16s'; b.style.transform = `scaleX(${0.2 + Math.random() * 0.8})`; });
    await wait(165);
  }
  f.forEach(b => { b.style.transition = ''; b.style.transform = ''; });
  $('#chart').classList.add('settled');
}

// Reveals and demo tilt
$$('.copy, .facts > div, .more > div, .exp-head, .garage-in > *, .work > .wrap > h2').forEach(e => e.classList.add('rv'));
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); if (e.target.id === 'chart') settle(); reveal.unobserve(e.target); }
}), { threshold: 0.12 });
$$('.rv, .chart').forEach(e => reveal.observe(e));
$$('.demo').forEach(d => {
  d.addEventListener('pointermove', e => {
    if (still || e.pointerType === 'touch') return;
    const b = d.getBoundingClientRect();
    d.style.setProperty('--ry', ((e.clientX - b.left) / b.width - 0.5) * 12 + 'deg');
    d.style.setProperty('--rx', (0.5 - (e.clientY - b.top) / b.height) * 12 + 'deg');
  });
  d.addEventListener('pointerleave', () => { d.style.setProperty('--rx', '0deg'); d.style.setProperty('--ry', '0deg'); });
});

// Each project demo evolves into the interests behind it
const evolving = still ? [] : [
  ['phone', ['Apps', 'AI', 'Drums']], ['bot', ['Games', 'Vision', 'AI']], ['chat', ['GPUs', 'AI', 'Speech']],
  ['git', ['Film', 'Book', 'Cars']], ['tier', ['Games', 'Motorbikes', 'Drums']]
].map(([k, list], i) => {
  const host = $(`[data-demo=${k}] .demo`);
  watch.observe(host);
  return [host, new Evolve(host, list, 6 + (i % 3) * 0.7)];
});

// Project demos
async function loop(el, fn) {
  watch.observe(el);
  if (still) { fn(0); return; }
  for (let n = 0; ; n++) {
    while (!visible.has(el) || document.hidden) await wait(300);
    await fn(n);
  }
}
{ // phone
  const demo = $('[data-demo=phone]'), box = $('.cards', demo);
  const items = [['Problem set 4', 'Worth 12%, due Friday'], ['Lab report', 'Worth 5%, due Thursday'], ['Midterm', 'Worth 25%, next Tuesday'], ['Reading quiz', 'Worth 1%, due tonight']];
  const els = items.map(([a, b]) => {
    const d = document.createElement('div');
    d.className = 'nc';
    d.innerHTML = `<b>${a}</b>${b}`;
    box.append(d);
    return d;
  });
  const orders = [[0, 1, 2, 3], [2, 0, 1, 3], [2, 0, 3, 1], [0, 2, 1, 3]];
  loop(demo, async n => {
    orders[n % 4].forEach((id, pos) => {
      els[id].style.transform = `translateY(${pos * 68}px)`;
      els[id].classList.toggle('hot', pos === 0);
    });
    await wait(2000);
  });
}
{ // results bot
  const demo = $('[data-demo=bot]'), shot = $('.shot', demo), sheet = $('.sheet', demo), btns = $$('.confirm i', demo);
  for (let i = 0; i < 10; i++) {
    const r = document.createElement('i');
    r.style.setProperty('--w', 50 + ((i * 37) % 45) + '%');
    shot.append(r);
  }
  ['Player', 'K', 'D', 'A'].forEach(t => sheet.insertAdjacentHTML('beforeend', `<span class="th">${t}</span>`));
  const data = [['One', 21, 14, 5], ['Two', 18, 13, 7], ['Three', 15, 15, 9], ['Four', 13, 16, 11], ['Five', 11, 15, 8]];
  const out = data.flat().map(v => {
    const s = document.createElement('span');
    sheet.append(s);
    return [s, v];
  });
  loop(demo, async () => {
    if (still) { out.forEach(([s, v]) => { s.textContent = v; }); return; }
    out.forEach(([s]) => { s.textContent = ''; s.classList.remove('new'); });
    await wait(1100);
    for (const [s, v] of out) { s.textContent = v; s.classList.add('new'); await wait(75); }
    await wait(700);
    btns[0].classList.add('press');
    out.forEach(([s]) => s.classList.remove('new'));
    await wait(420);
    btns[0].classList.remove('press');
    await wait(1200);
  });
}
{ // switchboard
  const demo = $('[data-demo=chat]'), box = $('.demo', demo), ps = $$('.win p', demo);
  const text = ['Same servers, same chats. This window is C# and WPF.', 'Same servers, same chats. This window is Swift and SwiftUI.'];
  loop(demo, async n => {
    if (still) { ps.forEach((p, i) => { p.textContent = text[i]; }); return; }
    const i = n % 2;
    box.classList.toggle('flip', i === 1);
    ps[i].textContent = '';
    for (const part of text[i].split(/(?<= )/)) { ps[i].textContent += part; await wait(115); }
    await wait(1300);
  });
}
{ // git graph
  const svg = $('.git');
  const cols = ['#9ad9c4', '#f0563a', '#eef2ec', '#e6b04a', '#5fb497'];
  const names = ['', '', '', 'Enzo', ''];
  let s = '<path pathLength="1" stroke="#e6b04a" style="--d:0s" d="M30 280H450"/><text x="30" y="308">main</text>';
  names.forEach((n, i) => {
    const y = 30 + i * 46, a = 40 + i * 14, b = 300 + i * 28;
    s += `<path pathLength="1" stroke="${cols[i]}" style="--d:${0.25 + i * 0.22}s" d="M${a} 280C${a + 42} 280 ${a + 20} ${y} ${a + 78} ${y}H${b - 70}C${b - 14} ${y} ${b - 34} 280 ${b} 280"/>`;
    s += `<text x="${a + 86}" y="${y - 9}">${n}</text>`;
    s += `<circle cx="${a + 150}" cy="${y}" r="6" fill="${cols[i]}" style="--d:${0.9 + i * 0.22}s"/><circle cx="${b}" cy="280" r="7" fill="${cols[i]}" style="--d:${2.2 + i * 0.25}s"/>`;
  });
  svg.innerHTML = s;
  watch.observe($('[data-demo=git]'));
}
{ // tiers
  const demo = $('[data-demo=tier]'), box = $('.tiers', demo);
  [['S', '#f0563a'], ['A', '#e6b04a'], ['B', '#9ad9c4'], ['C', '#eef2ec']].forEach(([t, c], i) => box.insertAdjacentHTML('beforeend', `<div class="tier" style="top:${i * 25.6}%"><b style="background:${c}">${t}</b></div>`));
  const tiles = ['Drums', 'Cars', 'AI', 'Motorbikes', 'GPUs', 'Games', 'Film', 'Apps'].map(n => {
    const d = document.createElement('div');
    d.className = 'tile';
    d.append(paint(n, '#0b3328', 2));
    box.append(d);
    return d;
  });
  loop(demo, async n => {
    const used = [0, 0, 0, 0];
    tiles.forEach((d, i) => {
      let row = (i * 5 + n * (i % 3 + 1)) % 4;
      while (used[row] >= 4) row = (row + 1) % 4;
      const col = used[row]++;
      setTimeout(() => { d.style.left = `calc(76px + ${col * 15.5}%)`; d.style.top = row * 25.6 + 2.5 + '%'; }, still ? 0 : i * 90);
    });
    await wait(2600);
  });
}

// Chart, values from the project's results table
{
  const data = [
    ['Guess the majority class', 0.100, 0.08, 0.12], ['Small audio network', 0.280, 0.22, 0.34], ['Hand-written acoustic rules', 0.305, 0.24, 0.37],
    ['WavLM, fine-tuned', 0.478, 0.40, 0.54], ['Language model on transcripts', 0.494, 0.42, 0.56],
    ['A person', 0.544, 0.44, 0.64, 'person'], ['Whisper, fine-tuned', 0.557, 0.48, 0.61, 'top']
  ];
  const max = 0.7, pc = v => (v / max) * 100 + '%';
  $('#chart').innerHTML = data.map(([n, v, lo, hi, c = '']) => `<div class="br ${c}"><span>${n}</span><div class="lane"><div class="fill" style="width:${pc(v)}"></div><div class="ci" style="left:${pc(lo)};width:${pc(hi - lo)}"></div><div class="val" style="left:calc(${pc(hi)} + 12px)">${v.toFixed(3)}</div></div></div>`).join('')
    + '<div class="axis">' + [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map(v => `<i style="left:${pc(v)}">${v}</i>`).join('') + '</div>';
}

// Race track
const road = $('#road'), done = $('#done'), car = $('#car'), stops = $$('#stops li');
done.setAttribute('d', road.getAttribute('d'));
const len = road.getTotalLength();
done.style.strokeDasharray = len;
const pins = stops.map((_, i) => {
  const p = road.getPointAtLength((len * (i + 0.5)) / stops.length);
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', p.x);
  c.setAttribute('cy', p.y);
  c.setAttribute('r', 8);
  $('#pins').append(c);
  return c;
});
// The marker becomes whatever that stop was about
const kinds = ['Care', 'Cars', 'Book', 'Vision', 'AI', 'Apps', 'Chat', 'Data', 'GPUs', 'Cap'];
const icons = kinds.map(k => paint(k, '#eef2ec', 2).toDataURL());
car.innerHTML = '<circle r="27"/><image x="-18" y="-12.6" width="36" height="25.2"/>';
let kindAt = -1;
let lapAt = 0;
function lapTarget() {
  const line = innerHeight * 0.52;
  const a = stops.map(s => { const b = s.getBoundingClientRect(); return b.top + b.height / 2; });
  let f = 0;
  if (a[0] > line) f = 0.5 - clamp((a[0] - line) / 300) * 0.5;
  else if (a.at(-1) <= line) f = a.length - 0.5 + clamp((line - a.at(-1)) / 200) * 0.5;
  else for (let i = 0; i < a.length - 1; i++) if (a[i] <= line && a[i + 1] > line) f = i + 0.5 + (line - a[i]) / (a[i + 1] - a[i]);
  return f / a.length;
}

// Marquee
const mqs = $$('.mq').map(m => {
  m.innerHTML += m.innerHTML + m.innerHTML;
  [...m.children].slice(m.children.length / 3).forEach(c => c.setAttribute('aria-hidden', 'true'));
  return { m, dir: +m.dataset.dir, x: 0 };
});

// Scroll meter
const bars = Array.from({ length: 16 }, () => $('#barSteps').appendChild(document.createElement('i')));

// Car rev counter that becomes a bike's, then a metronome, each time you let go
const gauges = [['Car', 10000, 8000, 900, 1000, 'rpm x 1000'], ['Motorbike', 14000, 12000, 1300, 1000, 'rpm x 1000'], ['Drums', 240, 200, 60, 20, 'bpm']];
let gi = 0, sweep = 0, clicks = 0, pendingGauge = false;
const tach = $('#tach'), tx = tach.getContext('2d');
let rpm = 900, held = false, engine = null;
const rev = $('#rev');
function engineOn() {
  if (!soundOn || engine) return;
  const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'sawtooth';
  o2.type = 'square';
  f.type = 'lowpass';
  g.gain.value = 0.0001;
  o.connect(f);
  o2.connect(f);
  f.connect(g).connect(out);
  o.start();
  o2.start();
  engine = { o, o2, f, g };
}
function engineOff() {
  if (!engine) return;
  engine.o.stop();
  engine.o2.stop();
  engine = null;
}
function hold(on) {
  if (held && !on) pendingGauge = true;
  held = on;
  if (on && !userTouched) enableSound(true);
  if (on) engineOn();
}
rev.addEventListener('pointerdown', () => hold(true));
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => hold(false)));
rev.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hold(true); } });
rev.addEventListener('keyup', () => hold(false));
rev.addEventListener('blur', () => hold(false));
rev.addEventListener('contextmenu', e => e.preventDefault());
watch.observe(tach);
function drawTach(dt, t) {
  const G = gauges[gi], top = G[1] * 0.87;
  const goal = held ? top + (rpm > top * 0.95 ? Math.sin(t * 60) * G[1] * 0.05 : 0) : G[3] + Math.sin(t * 7) * G[3] * 0.04;
  rpm += (goal - rpm) * (1 - Math.exp(-dt * (held ? 2.6 : 2)));
  if (engine) {
    const u = rpm / G[1];
    engine.o.frequency.value = (gi === 1 ? 300 : 220) * u;
    engine.o2.frequency.value = (gi === 1 ? 150 : 110) * u;
    engine.f.frequency.value = 300 + u * 1700;
    engine.g.gain.value = gi === 2 ? 0.0001 : clamp((u - 0.1) * 0.4, 0.0001, 0.2);
    if (!held && rpm < G[3] * 1.12) engineOff();
  }
  if (gi === 2 && held) {
    clicks += (dt * rpm) / 60;
    if (clicks >= 1) { clicks -= 1; strike('snare'); }
  }
  if (pendingGauge && !held && rpm < G[3] * 1.15) {
    pendingGauge = false;
    engineOff();
    gi = (gi + 1) % 3;
    rpm = gauges[gi][3];
    rev.textContent = gi === 2 ? 'Hold to speed up' : 'Hold to rev';
    sweep = 1;
  }
  sweep *= Math.exp(-dt * 3);
  const g = gauges[gi], gm = g[1], red = g[2];
  const C = 320, A0 = Math.PI * 0.75, A1 = Math.PI * 2.25, flat = v => A0 + (A1 - A0) * (v / gm);
  const ang = v => flat(Math.min(gm, v + sweep * gm * 0.9));
  tx.clearRect(0, 0, 640, 640);
  tx.fillStyle = '#072219';
  tx.beginPath();
  tx.arc(C, C, 310, 0, 7);
  tx.fill();
  tx.lineWidth = 8;
  tx.strokeStyle = '#e6b04a';
  tx.stroke();
  tx.lineWidth = 26;
  tx.strokeStyle = '#14503f';
  tx.beginPath();
  tx.arc(C, C, 262, A0, A1);
  tx.stroke();
  tx.strokeStyle = '#f0563a';
  tx.beginPath();
  tx.arc(C, C, 262, flat(red), A1);
  tx.stroke();
  tx.strokeStyle = '#9ad9c4';
  tx.beginPath();
  tx.arc(C, C, 262, A0, Math.min(flat(red), ang(rpm)));
  tx.stroke();
  tx.textAlign = 'center';
  tx.textBaseline = 'middle';
  for (let i = 0; i * g[4] <= gm; i += gi ? 2 : 1) {
    const a = flat(i * g[4]);
    tx.fillStyle = i * g[4] >= red ? '#f0563a' : '#eef2ec';
    tx.font = '800 34px Anybody, Arial Black, sans-serif';
    tx.fillText(gi === 2 ? i * 20 : i, C + Math.cos(a) * 208, C + Math.sin(a) * 208);
  }
  const a = ang(rpm);
  tx.strokeStyle = '#eef2ec';
  tx.lineWidth = 9;
  tx.lineCap = 'round';
  tx.beginPath();
  tx.moveTo(C - Math.cos(a) * 40, C - Math.sin(a) * 40);
  tx.lineTo(C + Math.cos(a) * 236, C + Math.sin(a) * 236);
  tx.stroke();
  tx.lineCap = 'butt';
  tx.fillStyle = '#e6b04a';
  tx.beginPath();
  tx.arc(C, C, 24, 0, 7);
  tx.fill();
  tx.fillStyle = '#eef2ec';
  tx.font = '500 30px "DM Mono", monospace';
  tx.fillText(gi === 2 ? Math.round(rpm) : Math.round(rpm / 10) * 10, C, 440);
  tx.fillStyle = '#9ad9c4';
  tx.font = '500 22px "DM Mono", monospace';
  tx.fillText(g[5], C, 486);
  tx.fillStyle = '#eef2ec';
  tx.font = '800 32px Anybody, Arial Black, sans-serif';
  tx.fillText(g[0], C, 560);
}

// One loop for everything tied to scroll
let last = performance.now(), lastY = scrollY, vel = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05), t = now / 1000;
  last = now;
  const y = scrollY;
  vel += ((y - lastY) - vel) * 0.1;
  lastY = y;
  const prog = y / Math.max(1, document.documentElement.scrollHeight - innerHeight);
  bars.forEach((b, i) => b.classList.toggle('on', prog * 16 > i + 0.02));
  const br = big.getBoundingClientRect();
  if (br.top < innerHeight && br.bottom > -200) {
    const lit = clamp((innerHeight * 0.92 - br.top) / (innerHeight * 0.55)) * words.length;
    words.forEach((w, i) => w.classList.toggle('lit', i < lit));
  }
  const L = lapTarget();
  lapAt += (L - lapAt) * (still ? 1 : 1 - Math.exp(-dt * 7));
  const p = road.getPointAtLength(len * lapAt);
  car.setAttribute('transform', `translate(${p.x} ${p.y})`);
  done.style.strokeDashoffset = len * (1 - lapAt);
  const stopAt = Math.floor(L * stops.length - 0.5 + 0.4);
  const kind = clamp(stopAt, 0, kinds.length - 1);
  if (kind !== kindAt) {
    kindAt = kind;
    car.lastChild.setAttribute('href', icons[kind]);
    if (!still) car.lastChild.animate([{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
  }
  stops.forEach((s, i) => { s.classList.toggle('on', i === clamp(stopAt, 0, stops.length - 1)); pins[i].classList.toggle('on', i <= stopAt); });
  if (!still) mqs.forEach(o => {
    const third = o.m.scrollWidth / 3;
    o.x = (o.x + dt * 60 * o.dir + vel * 0.5 * o.dir) % third;
    o.m.style.transform = `translateX(${-(((o.x % third) + third) % third)}px)`;
  });
  beat *= Math.exp(-dt * 6);
  evolving.forEach(([host, ev]) => { if (visible.has(host)) ev.step(dt, beat); });
  if (want === at) want = -1;
  if (want >= 0 && evolveTo(want)) want = -1;
  if (auto && heroSeen && !document.hidden) {
    sinceEvolve += dt;
    if (sinceEvolve > 8) evolveTo((at + 1) % interests.length);
  }
  if (visible.has(waveC)) drawWave(still ? 1 : t);
  if (visible.has(face)) drawFace(dt);
  if (visible.has(tach) || engine) drawTach(dt, still ? 0 : t);
}
requestAnimationFrame(frame);
