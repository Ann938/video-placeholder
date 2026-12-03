// Заглушка для видео: «магия» → размытый кадр → чёткий кадр. Светлая и тёмная тема.
const T_MAGIC = 3800, T_BLUR = 1800, T_HOLD = 3200, T_OUT = 600; // мс
const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.4 4.6 2.9 7.6 10 10-7.1 2.4-9.6 5.4-10 10-.4-4.6-2.9-7.6-10-10 7.1-2.4 9.6-5.4 10-10Z"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z"/></svg>';
const AGAIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4h-4"/></svg>';
const C = ['var(--a1)', 'var(--a2)', 'var(--a3)', 'var(--a4)'];
const r = (a, b) => (a + Math.random() * (b - a)).toFixed(1);

const blobs = (list) => list.map(([x, y, w, h, c, d]) => `<span class="blob" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;background:${C[c]};animation-delay:${d}s"></span>`).join('');
const sparks = (n) => Array.from({ length: n }, (_, i) => `<span class="sp" style="left:${r(8, 88)}%;top:${r(10, 82)}%;animation-delay:${(i * 0.37).toFixed(2)}s;width:${[12, 16, 24][i % 3]}px;height:${[12, 16, 24][i % 3]}px">${STAR}</span>`).join('');

const VARIANTS = [
  { cls: 'v-aura', name: 'Аура', desc: 'Мягкие цветные пятна медленно плывут и искрятся',
    html: () => blobs([[-10, -25, 55, 90, 0, 0], [40, 10, 50, 80, 1, -2], [5, 45, 45, 70, 2, -4], [60, -20, 40, 70, 3, -6]]) + sparks(5) },
  { cls: 'v-shimmer', name: 'Перелив', desc: 'Нежный градиент, по нему проходит блик', html: () => '' },
  { cls: 'v-sparks', name: 'Искры', desc: 'Звёздочки вспыхивают и гаснут в разных местах', html: () => sparks(14) },
  { cls: 'v-breath', name: 'Дыхание', desc: 'Свечение в центре «дышит», звезда пульсирует', html: () => `<span class="glowc"></span><span class="star">${STAR}</span>` },
  { cls: 'v-dots', name: 'Точки', desc: 'Сетка точек, по ней плавно гуляет световое пятно', html: () => '<span class="tint"></span><span class="grid-d"></span>', dots: true },
  { cls: 'v-edge', name: 'Свечение по краю', desc: 'Радужная подсветка бежит по контуру', html: () => '<span class="ring"></span><span class="inner"></span>' },
  { cls: 'v-waves', name: 'Волны', desc: 'Плавные цветные волны, как северное сияние', html: () => [0, 1, 2].map((i) => `<span class="band" style="top:${20 + i * 22}%;background:${C[i + 1]};animation-delay:${-i * 2}s"></span>`).join('') },
  { cls: 'v-pollen', name: 'Пыльца', desc: 'Светящиеся частицы поднимаются вверх', html: () => Array.from({ length: 22 }, (_, i) => { const s = r(4, 10); return `<span class="pt" style="left:${r(2, 96)}%;width:${s}px;height:${s}px;--c:${C[i % 4]};animation-duration:${r(3, 6)}s;animation-delay:-${r(0, 6)}s"></span>`; }).join('') },
  { cls: 'v-star', name: 'Звезда', desc: 'Звезда в центре, вокруг круги и огоньки', html: () => `<span class="rip"></span><span class="rip" style="animation-delay:.8s"></span><span class="rip" style="animation-delay:1.6s"></span><span class="orb" style="--c:var(--a3)"></span><span class="orb" style="--c:var(--a4);animation-delay:-1.5s"></span><span class="star">${STAR}</span>` },
  { cls: 'v-tiles', name: 'Мозаика', desc: 'Плитки мерцают фирменными цветами', html: () => Array.from({ length: 8 * 6 }, (_, i) => `<span class="tl" style="--c:${C[i % 4]};animation-delay:-${r(0, 2.6)}s"></span>`).join('') },
];

const grid = document.getElementById('grid');
const cards = VARIANTS.map((v, i) => {
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `<div class="stage ${v.cls} video"><div class="magic">${v.html()}</div><img class="frame" src="img/result.jpg" alt=""><span class="play">${PLAY}</span></div>
    <div class="meta"><div class="txt"><b><i>${String(i + 1).padStart(2, '0')}</i>${v.name}</b><p>${v.desc}</p></div><button class="again" title="Запустить заново" aria-label="Запустить заново">${AGAIN}</button></div>`;
  grid.appendChild(card);
  const c = { v, stage: card.querySelector('.stage'), timers: [] };
  card.querySelector('.again').onclick = () => run(c);
  return c;
});

function setState(c, s) {
  c.stage.classList.remove('s-blur', 's-sharp', 's-out');
  if (s) c.stage.classList.add(s);
}
function run(c) {
  c.timers.forEach(clearTimeout);
  c.timers = [];
  setState(c, '');
  const at = (ms, f) => c.timers.push(setTimeout(f, ms));
  at(T_MAGIC, () => setState(c, 's-blur'));
  at(T_MAGIC + T_BLUR, () => setState(c, 's-sharp'));
  at(T_MAGIC + T_BLUR + T_HOLD, () => setState(c, 's-out'));
  at(T_MAGIC + T_BLUR + T_HOLD + T_OUT, () => run(c));
}
cards.forEach((c, i) => setTimeout(() => run(c), i * 250));

// 05 Точки: световое пятно гуляет по сетке
(function loop(t) {
  for (const c of cards) if (c.v.dots) c.stage.style.setProperty('--mx', (50 + 35 * Math.sin(t / 1400)).toFixed(1) + '%');
  requestAnimationFrame(loop);
})(0);

// мозаика: число колонок под формат
function tilesCols(fmt) {
  const cols = fmt === '9/16' ? 4 : fmt === '1/1' ? 6 : 8, rows = fmt === '9/16' ? 8 : 6;
  for (const c of cards) if (c.v.cls === 'v-tiles') {
    const m = c.stage.querySelector('.magic');
    m.style.setProperty('--cols', cols);
    m.innerHTML = Array.from({ length: cols * rows }, (_, i) => `<span class="tl" style="--c:${C[i % 4]};animation-delay:-${r(0, 2.6)}s"></span>`).join('');
  }
}

// выбор темы, формата и результата запоминается между обновлениями страницы
const KEY = 'vp-settings';
const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
function apply(segName, v) {
  const seg = document.querySelector(`[data-seg="${segName}"]`);
  seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === v));
  if (segName === 'theme') document.body.className = v;
  else if (segName === 'fmt') { document.body.dataset.fmt = v; cards.forEach((c) => c.stage.style.setProperty('--ar', v)); tilesCols(v); }
  else cards.forEach((c) => c.stage.classList.toggle('video', v === 'video'));
}
for (const [k, v] of Object.entries(saved)) if (document.querySelector(`[data-seg="${k}"] [data-v="${v}"]`)) apply(k, v);
document.querySelectorAll('[data-seg]').forEach((seg) => {
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    apply(seg.dataset.seg, b.dataset.v);
    saved[seg.dataset.seg] = b.dataset.v;
    localStorage.setItem(KEY, JSON.stringify(saved));
  });
});
document.querySelector('[data-restart-all]').onclick = () => cards.forEach((c, i) => { c.timers.forEach(clearTimeout); setState(c, ''); c.timers = [setTimeout(() => run(c), i * 250)]; });
window.__cards = cards;
