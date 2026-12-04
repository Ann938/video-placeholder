// Заглушка для видео: «магия» → размытый кадр → чёткий кадр. Светлая и тёмная тема.
const T_MAGIC = 3800, T_BLUR = 1800, T_HOLD = 3600, T_OUT = 600; // мс
const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.4 4.6 2.9 7.6 10 10-7.1 2.4-9.6 5.4-10 10-.4-4.6-2.9-7.6-10-10 7.1-2.4 9.6-5.4 10-10Z"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z"/></svg>';
const AGAIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4h-4"/></svg>';
const C = ['var(--a1)', 'var(--a2)', 'var(--a3)', 'var(--a4)'];
const r = (a, b) => (a + Math.random() * (b - a)).toFixed(1);

const sparks = (n) => Array.from({ length: n }, (_, i) => `<span class="sp" style="left:${r(8, 88)}%;top:${r(10, 82)}%;animation-delay:${(i * 0.37).toFixed(2)}s;width:${[12, 16, 24][i % 3]}px;height:${[12, 16, 24][i % 3]}px">${STAR}</span>`).join('');

const VARIANTS = [
  { n: '01', cls: 'v-shimmer', name: 'Перелив', desc: 'Нежный градиент, по нему проходит блик', html: () => '' },
  { n: '02', cls: 'v-sparks', name: 'Искры', desc: 'Звёздочки вспыхивают и гаснут в разных местах', html: () => sparks(14) },
  { n: '03', cls: 'v-dots', name: 'Точки', desc: 'Сетка точек, по ней плавно гуляет световое пятно', html: () => '<span class="tint"></span><span class="grid-d"></span>', dots: true, chosen: true },
];

const grid = document.getElementById('grid');
const cards = VARIANTS.map((v, i) => {
  const card = document.createElement('article');
  card.className = 'card' + (v.chosen ? ' chosen' : '');
  card.innerHTML = `<div class="stage ${v.cls} video"><div class="magic">${v.html()}</div><img class="frame blurred" src="img/result.jpg" alt=""><img class="frame sharp" src="img/result.jpg" alt=""><span class="play">${PLAY}</span></div>
    <div class="meta"><div class="txt"><b><i>${v.n}</i>${v.name}${v.chosen ? '<span class="badge">Выбрали</span>' : ''}</b><p>${v.desc}</p></div><button class="again" title="Запустить заново" aria-label="Запустить заново">${AGAIN}</button></div>`;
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


// выбор темы, формата и результата запоминается между обновлениями страницы
const KEY = 'vp-settings';
const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
function apply(segName, v) {
  const seg = document.querySelector(`[data-seg="${segName}"]`);
  seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === v));
  if (segName === 'theme') document.body.className = v;
  else if (segName === 'fmt') { document.body.dataset.fmt = v; cards.forEach((c) => c.stage.style.setProperty('--ar', v));  }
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
