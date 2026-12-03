// Заглушка для видео: 10 вариантов анимации генерации → проявление результата.
// Цикл каждой карточки: генерация GEN с → проявление REV с → показ HOLD с → затухание OUT с → заново.
const GEN = 5.5, REV = 2, HOLD = 3, OUT = 0.6;
const PAL = [[80, 96, 217], [178, 107, 255], [255, 122, 184], [61, 214, 245]]; // #5060D9 #B26BFF #FF7AB8 #3DD6F5
const BG = [11, 14, 38];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const ease = (x) => 1 - Math.pow(1 - x, 3);

/* ---------- спрайты свечения ---------- */
const spriteCache = new Map();
function glow(c, size = 64, core = 0.18) {
  const key = c.join() + size + core;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(core, rgba(c, 0.9));
  gr.addColorStop(0.45, rgba(c, 0.25));
  gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  spriteCache.set(key, cv);
  return cv;
}
function glint(c, size = 48) {
  const key = 'g' + c.join() + size;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d'), m = size / 2;
  g.drawImage(glow(c, size, 0.12), 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[size, size * 0.06], [size * 0.06, size]]) {
    const gr = g.createRadialGradient(m, m, 0, m, m, m);
    gr.addColorStop(0, 'rgba(255,255,255,.95)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(m - w / 2, m - h / 2, w, h);
  }
  spriteCache.set(key, cv);
  return cv;
}

/* ---------- WebGL ---------- */
const GL_HEAD = `precision highp float;
uniform vec2 R; uniform float T; uniform float P; uniform float Q;
const vec3 C1=vec3(.314,.376,.851), C2=vec3(.698,.42,1.), C3=vec3(1.,.478,.722), C4=vec3(.239,.839,.961), BG=vec3(.043,.055,.149);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*vn(p);p=m*p;a*=.5;}return v;}
float stars(vec2 uv,float sc,float t){vec2 g=uv*sc,id=floor(g),f=fract(g)-.5;float h=h21(id);if(h<.78)return 0.;vec2 o=(vec2(h21(id+3.1),h21(id+7.7))-.5)*.6;vec2 d=f-o;float tw=pow(.5+.5*sin(t*2.5+h*60.),6.);float core=min(.0009/dot(d,d),1.4);float cr=max(0.,1.-abs(d.x)*60.)*max(0.,1.-abs(d.y)*7.)+max(0.,1.-abs(d.y)*60.)*max(0.,1.-abs(d.x)*7.);return (core+cr*.5)*tw;}
`;
function makeGL(canvas, body) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, GL_HEAD + body));
  gl.linkProgram(pr);
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['R', 'T', 'P', 'Q'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  return (t, p, q) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.R, canvas.width, canvas.height);
    gl.uniform1f(U.T, t);
    gl.uniform1f(U.P, p);
    gl.uniform1f(U.Q, q);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* ---------- варианты ---------- */
const VARIANTS = [
  {
    name: 'Аврора',
    desc: 'Северное сияние из фирменных цветов и искры. Результат проявляется из размытия',
    reveal: 'r-blur',
    gl: `void main(){vec2 uv=gl_FragCoord.xy/R;float as=R.x/R.y;vec2 p=vec2(uv.x*as,uv.y)*1.4;float t=T*.22;
float n1=fbm(p+vec2(t,-t*.7));float n2=fbm(p*1.4+n1*1.8+vec2(-t*.8,t*.5));float n3=fbm(p*.7+n2*1.2+t*.3);
vec3 col=mix(C1,C2,smoothstep(.25,.75,n1));col=mix(col,C3,smoothstep(.45,.85,n2)*.85);col=mix(col,C4,smoothstep(.55,.9,n3)*.75);
float curtain=.55+.65*pow(.5+.5*sin(p.x*2.2+n2*5.+T*.6),2.);col*=curtain;
col=mix(BG,col,.5+.5*P);
col+=stars(vec2(uv.x*as,uv.y),12.,T)*(.6+.6*P);
float vig=smoothstep(1.2,.3,length(uv-.5)*1.4);col*=.75+.25*vig;
gl_FragColor=vec4(col,1.);}`,
  },
  {
    name: 'Туманность',
    desc: 'Галактика из тысяч частиц сжимается к центру. Результат раскрывается кругом',
    reveal: 'r-circle',
    canvas: {
      init(s) {
        s.parts = Array.from({ length: 1500 }, (_, i) => ({
          arm: i % 3,
          r: Math.pow(Math.random(), 0.65),
          off: (Math.random() - 0.5) * (0.35 + Math.random() * 0.5),
          sz: rnd(0.6, 2),
          c: pick(PAL),
          tw: rnd(0, 6.28),
        }));
      },
      frame(s, ctx, w, h, t, p, q, d) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(11,14,38,.3)';
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.62 * (1 - 0.4 * p) * (1 + q * 2.5) * Math.max(w / h, 1) ** 0.4;
        ctx.globalCompositeOperation = 'lighter';
        const tilt = 0.62;
        for (const a of s.parts) {
          const ang = a.arm * 2.094 + a.r * 4.4 + a.off + t * (0.25 + 0.7 * (1 - a.r)) * (1 + p);
          const rr = a.r * R;
          const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * tilt;
          const al = (0.25 + 0.55 * Math.sin(t * 3 + a.tw) ** 2) * (1 - q * 0.6);
          ctx.fillStyle = rgba(a.c, al);
          const z = a.sz * d;
          ctx.fillRect(x, y, z, z);
        }
        const cr = Math.min(w, h) * (0.16 + 0.22 * p);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
        g.addColorStop(0, `rgba(255,255,255,${0.55 + 0.4 * p})`);
        g.addColorStop(0.25, rgba(PAL[1], 0.45));
        g.addColorStop(1, rgba(PAL[0], 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cr * 1.3, cr, 0, 0, 6.29);
        ctx.fill();
      },
    },
  },
  {
    name: 'Звёздная пыль',
    desc: 'Волшебная палочка рисует искрами. Результат проявляется взмахом',
    reveal: 'r-sweep',
    canvas: {
      init(s) { s.ps = []; s.prev = null; },
      frame(s, ctx, w, h, t, p, q, d, dt) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(11,14,38,.22)';
        ctx.fillRect(0, 0, w, h);
        // мягкие пятна фона
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const bx = w * (0.5 + 0.35 * Math.sin(t * 0.3 + i * 2.1)), by = h * (0.5 + 0.3 * Math.cos(t * 0.25 + i * 1.7));
          const br = Math.min(w, h) * 0.55;
          const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
          g.addColorStop(0, rgba(PAL[i], 0.035 + 0.03 * p));
          g.addColorStop(1, rgba(PAL[i], 0));
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        const k = t * 1.15;
        const x = w / 2 + Math.cos(k * 1.3) * w * 0.34, y = h / 2 + Math.sin(k * 2.1) * h * 0.3;
        const vx = s.prev ? x - s.prev[0] : 0, vy = s.prev ? y - s.prev[1] : 0;
        s.prev = [x, y];
        const n = Math.round((7 + 14 * p) * (1 - q));
        for (let i = 0; i < n; i++) {
          s.ps.push({
            x: x + rnd(-6, 6) * d, y: y + rnd(-6, 6) * d,
            vx: -vx * 0.15 + rnd(-0.6, 0.6) * d, vy: -vy * 0.15 + rnd(-0.6, 0.4) * d,
            life: 0, max: rnd(0.8, 2.2), sz: rnd(10, 26) * d, c: Math.random() < 0.3 ? [255, 255, 255] : pick(PAL), rot: Math.random() < 0.35,
          });
        }
        const keep = [];
        for (const a of s.ps) {
          a.life += dt;
          if (a.life > a.max) continue;
          a.x += a.vx; a.y += a.vy; a.vy += 0.012 * d; a.vx *= 0.985;
          const al = Math.sin((a.life / a.max) * Math.PI) * (0.6 + 0.4 * Math.sin(a.life * 18 + a.sz));
          ctx.globalAlpha = Math.max(0, al);
          const spr = a.rot ? glint(a.c) : glow(a.c, 48, 0.1);
          const z = a.sz * (a.rot ? 1 : 0.6);
          ctx.drawImage(spr, a.x - z / 2, a.y - z / 2, z, z);
          keep.push(a);
        }
        s.ps = keep;
        ctx.globalAlpha = 1 - q;
        const z = 54 * d;
        ctx.drawImage(glint([255, 255, 255], 64), x - z / 2, y - z / 2, z, z);
        ctx.globalAlpha = 1;
      },
    },
  },
  {
    name: 'Жидкое стекло',
    desc: 'Капли сливаются и перетекают, как ртуть. Результат растекается пятнами',
    reveal: 'r-ink',
    dom: {
      init(s, stage) {
        const goo = document.createElement('div');
        goo.className = 'goo';
        const cols = ['#5060D9', '#B26BFF', '#FF7AB8', '#3DD6F5', '#8C99FF', '#B26BFF', '#5060D9'];
        s.bl = cols.map((c, i) => {
          const el = document.createElement('span');
          el.style.background = `radial-gradient(circle at 35% 30%, #fff 0%, ${c} 22%, ${c} 60%, rgba(11,14,38,.9) 100%)`;
          goo.appendChild(el);
          return { el, sp: rnd(0.4, 0.9), ph: rnd(0, 6.28), ax: rnd(0.18, 0.36), ay: rnd(0.15, 0.32), sz: i === 0 ? 0.34 : rnd(0.14, 0.26) };
        });
        const gl = document.createElement('div');
        gl.className = 'gloss';
        stage.prepend(gl);
        stage.prepend(goo);
      },
      frame(s, stage, t, p, q) {
        const w = stage.clientWidth, h = stage.clientHeight, m = Math.min(w, h);
        for (const b of s.bl) {
          const size = m * b.sz * (1 + 0.9 * p + q * 3);
          const x = w / 2 + Math.sin(t * b.sp + b.ph) * w * b.ax * (1 - 0.3 * p) - size / 2;
          const y = h / 2 + Math.cos(t * b.sp * 1.3 + b.ph) * h * b.ay * (1 - 0.3 * p) - size / 2;
          b.el.style.width = b.el.style.height = size + 'px';
          b.el.style.transform = `translate(${x}px,${y}px)`;
        }
      },
    },
  },
  {
    name: 'Портал',
    desc: 'Закручивающийся вихрь с сияющим центром. Результат выходит из середины',
    reveal: 'r-circle',
    gl: `void main(){vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);p*=mix(1.5,.95,P)/(1.+Q*2.);
float r=length(p),a=atan(p.y,p.x);float lr=log(r+1e-3);
float arms=sin(a*3.+lr*7.-T*2.6)*.5+.5;float arms2=sin(a*5.-lr*5.-T*1.7)*.5+.5;
float n=fbm(vec2(cos(a),sin(a))*2.+vec2(lr*2.5-T*.9,T*.2));
float v=arms*.6+arms2*.3+n*.6;
vec3 col=mix(C1,C2,smoothstep(.3,.9,v));
col=mix(col,C4,smoothstep(.7,1.2,v)*smoothstep(.6,.1,r));
col=mix(col,C3,smoothstep(.15,.5,r)*smoothstep(.75,.35,r)*arms2*.7);
float ring=smoothstep(.025,.0,abs(r-.42-.03*sin(a*6.+T*2.)));
float mask=smoothstep(.75,.15,r);
col=col*mask*(.6+.8*v);
col+=vec3(.85,.8,1.)*(.025/(r+.02))*(.5+.7*P);
col+=mix(C4,C3,.5+.5*sin(T))*ring*mask*.9;
col=mix(BG,col,clamp(mask+.15,0.,1.));
col+=stars(gl_FragCoord.xy/min(R.x,R.y),14.,T)*.7*(1.-mask);
gl_FragColor=vec4(col,1.);}`,
  },
  {
    name: 'Призма',
    desc: 'Блики света и радуга, как сквозь стекло. Результат приходит волной света',
    reveal: 'r-sweep',
    gl: `float caus(vec2 uv,float t){vec2 p=mod(uv*6.28318,6.28318)-250.;vec2 i=p;float c=1.,inten=.005;
for(int n=0;n<5;n++){float tt=t*(1.-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
c/=5.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
void main(){vec2 uv=gl_FragCoord.xy/min(R.x,R.y)*.55;float t=T*.45+23.;
vec3 c=vec3(caus(uv+vec2(.007,0.),t),caus(uv,t),caus(uv-vec2(.007,0.),t));
vec2 q=gl_FragCoord.xy/R;
vec3 base=mix(C1*.5,C2*.55,q.y)+C4*.12*q.x;
float beam=pow(max(0.,1.-abs(dot(q-.5,vec2(cos(T*.4),sin(T*.4))))*3.),3.);
vec3 rainbow=.5+.5*cos(6.28318*(q.x*1.2+q.y*.6-T*.15+vec3(0.,.33,.67)));
vec3 col=mix(BG,base,.65+.35*P)+c*(.8+.6*P)*mix(vec3(1.),rainbow,.55)+rainbow*beam*.3*(.5+P);
gl_FragColor=vec4(col,1.);}`,
  },
  {
    name: 'Созвездие',
    desc: 'Звёзды соединяются линиями, по ним бегут импульсы. Результат собирается из точек',
    reveal: 'r-dots',
    canvas: {
      init(s) {
        s.n = Array.from({ length: 48 }, () => ({ x: Math.random(), y: Math.random(), vx: rnd(-0.02, 0.02), vy: rnd(-0.02, 0.02), c: pick(PAL), tw: rnd(0, 6.28), sz: rnd(0.6, 1.2) }));
        s.pulses = [];
      },
      frame(s, ctx, w, h, t, p, q, d, dt) {
        ctx.globalCompositeOperation = 'source-over';
        const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
        bg.addColorStop(0, '#1B214C');
        bg.addColorStop(1, '#0B0E26');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        const m = Math.max(w, h);
        for (const a of s.n) {
          a.x += a.vx * dt; a.y += a.vy * dt;
          if (a.x < 0 || a.x > 1) a.vx *= -1;
          if (a.y < 0 || a.y > 1) a.vy *= -1;
          a.px = a.x * w; a.py = a.y * h;
        }
        const D = m * (0.13 + 0.13 * p);
        const links = [];
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineWidth = 1 * d;
        for (let i = 0; i < s.n.length; i++) for (let j = i + 1; j < s.n.length; j++) {
          const A = s.n[i], B = s.n[j], dist = Math.hypot(A.px - B.px, A.py - B.py);
          if (dist > D) continue;
          const al = (1 - dist / D) * (0.35 + 0.4 * p) * (1 - q);
          const g = ctx.createLinearGradient(A.px, A.py, B.px, B.py);
          g.addColorStop(0, rgba(A.c, al));
          g.addColorStop(1, rgba(B.c, al));
          ctx.strokeStyle = g;
          ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(B.px, B.py); ctx.stroke();
          links.push([A, B]);
        }
        if (links.length && Math.random() < 0.25 + 0.5 * p) {
          const [A, B] = pick(links);
          s.pulses.push({ A, B, k: 0, sp: rnd(0.8, 1.6) });
        }
        s.pulses = s.pulses.filter((u) => (u.k += dt * u.sp) < 1);
        for (const u of s.pulses) {
          const x = u.A.px + (u.B.px - u.A.px) * u.k, y = u.A.py + (u.B.py - u.A.py) * u.k, z = 22 * d;
          ctx.globalAlpha = Math.sin(u.k * Math.PI) * (1 - q);
          ctx.drawImage(glow([255, 255, 255], 48, 0.15), x - z / 2, y - z / 2, z, z);
        }
        for (const a of s.n) {
          const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + a.tw);
          const z = (14 + 18 * tw * (0.5 + p)) * a.sz * d;
          ctx.globalAlpha = (0.55 + 0.45 * tw) * (1 - q * 0.7);
          ctx.drawImage(tw > 0.85 ? glint(a.c) : glow(a.c, 48, 0.12), a.px - z / 2, a.py - z / 2, z, z);
        }
        ctx.globalAlpha = 1;
      },
    },
  },
  {
    name: 'Акварель',
    desc: 'Капли краски распускаются на бумаге. Результат проявляется как отпечаток',
    reveal: 'r-ink',
    canvas: {
      init(s, w, h) {
        s.paint = document.createElement('canvas');
        s.wet = document.createElement('canvas');
        s.drops = [];
        s.next = 0;
        s.resize = (w, h) => {
          for (const c of [s.paint, s.wet]) { c.width = Math.max(8, w >> 2); c.height = Math.max(8, h >> 2); }
          const g = s.paint.getContext('2d');
          g.fillStyle = '#0B0E26';
          g.fillRect(0, 0, s.paint.width, s.paint.height);
        };
        s.resize(w, h);
      },
      frame(s, ctx, w, h, t, p, q, d, dt) {
        const pw = s.paint.width, ph = s.paint.height, pg = s.paint.getContext('2d'), wg = s.wet.getContext('2d');
        const drawDrop = (g, a, r) => {
          const gr = g.createRadialGradient(a.x * pw, a.y * ph, 0, a.x * pw, a.y * ph, r);
          gr.addColorStop(0, rgba(a.c, 0.22));
          gr.addColorStop(0.7, rgba(a.c, 0.32));
          gr.addColorStop(0.92, rgba(a.c, 0.55));
          gr.addColorStop(1, rgba(a.c, 0));
          g.fillStyle = gr;
          g.beginPath();
          // неровный край капли
          for (let i = 0; i <= 24; i++) {
            const an = (i / 24) * 6.283, rr = r * (1 + 0.08 * Math.sin(an * 5 + a.seed) + 0.05 * Math.sin(an * 9 + a.seed * 2));
            const x = a.x * pw + Math.cos(an) * rr, y = a.y * ph + Math.sin(an) * rr;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.fill();
        };
        s.next -= dt;
        if (s.next <= 0 && q === 0) {
          s.drops.push({ x: rnd(0.1, 0.9), y: rnd(0.1, 0.9), c: pick(PAL), rmax: Math.min(pw, ph) * rnd(0.18, 0.42), age: 0, seed: rnd(0, 6) });
          s.next = rnd(0.12, 0.3) * (1 - 0.5 * p);
        }
        pg.globalCompositeOperation = 'source-over';
        pg.fillStyle = 'rgba(11,14,38,.005)';
        pg.fillRect(0, 0, pw, ph);
        wg.clearRect(0, 0, pw, ph);
        const keep = [];
        for (const a of s.drops) {
          a.age += dt;
          const r = a.rmax * (1 - Math.exp(-a.age * 1.8));
          if (a.age > 2.6) { drawDrop(pg, a, r); continue; }
          drawDrop(wg, a, r);
          keep.push(a);
        }
        s.drops = keep;
        ctx.globalCompositeOperation = 'source-over';
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(s.paint, 0, 0, w, h);
        ctx.drawImage(s.wet, 0, 0, w, h);
      },
    },
  },
  {
    name: 'Светлячки',
    desc: 'Огоньки кружат по орбитам, ускоряются и сходятся во вспышку',
    reveal: 'r-flash',
    canvas: {
      init(s) {
        s.o = Array.from({ length: 9 }, (_, i) => ({ rx: rnd(0.18, 0.42), ry: rnd(0.12, 0.34), rot: rnd(0, 3.14), sp: rnd(0.6, 1.2) * (i % 2 ? 1 : -1), ph: rnd(0, 6.28), c: PAL[i % 4], sz: rnd(0.8, 1.3) }));
      },
      frame(s, ctx, w, h, t, p, q, d) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(11,14,38,.12)';
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, m = Math.min(w, h) * Math.max(w / h, 1) ** 0.5;
        ctx.globalCompositeOperation = 'lighter';
        const shrink = 1 - 0.65 * p * p, speed = 1 + 2.2 * p;
        for (const a of s.o) {
          const k = t * a.sp * speed + a.ph;
          const ex = Math.cos(k) * a.rx * m * shrink, ey = Math.sin(k) * a.ry * m * shrink;
          const x = cx + ex * Math.cos(a.rot) - ey * Math.sin(a.rot), y = cy + ex * Math.sin(a.rot) + ey * Math.cos(a.rot);
          const z = 46 * a.sz * d * (1 + 0.3 * Math.sin(t * 5 + a.ph));
          ctx.globalAlpha = 0.9;
          ctx.drawImage(glow(a.c, 64, 0.16), x - z / 2, y - z / 2, z, z);
        }
        const cr = Math.min(w, h) * (0.12 + 0.3 * p * p);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
        g.addColorStop(0, `rgba(255,255,255,${0.15 + 0.5 * p * p})`);
        g.addColorStop(0.4, rgba(PAL[1], 0.18 * p));
        g.addColorStop(1, rgba(PAL[0], 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      },
    },
  },
  {
    name: 'Голограмма',
    desc: 'Переливающаяся голографическая плёнка с бликом. Результат появляется с радужным отсветом',
    reveal: 'r-holo',
    gl: `void main(){vec2 uv=gl_FragCoord.xy/R;float as=R.x/R.y;vec2 p=vec2(uv.x*as,uv.y);
float h=fbm(p*2.2+vec2(T*.08,-T*.05))*1.2+.25*sin(p.x*6.+p.y*4.+T*.7);
vec2 L=vec2(.5+.4*sin(T*.5),.5+.4*cos(T*.37));
float ang=dot(normalize(uv-L+.001),vec2(.7071));
vec3 irid=.5+.5*cos(6.28318*(h*1.6+ang*.35+T*.06+vec3(0.,.33,.67)));
vec3 pal=mix(mix(C1,C2,uv.x),mix(C4,C3,uv.x),uv.y);
vec3 col=mix(pal,irid,.32);
col+=(.5+.5*sin((p.x+p.y)*R.y*.35))*.02;
float dd=dot(uv-.5,normalize(vec2(1.,.6)))-mod(T*.3,2.2)+1.1;
col+=vec3(exp(-dd*dd*90.))*.85;
col=mix(BG,col,.45+.55*P);
col+=stars(p,10.,T)*.6;
gl_FragColor=vec4(col,1.);}`,
  },
];

/* ---------- карточки ---------- */
const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z"/></svg>';
const ICON_AGAIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4h-4"/></svg>';
const grid = document.getElementById('grid');
let MODE = 'video';
const cards = VARIANTS.map((v, i) => {
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `<div class="stage ${v.reveal} video"><div class="resw"><img class="res" src="img/result.jpg" alt=""></div><span class="flash"></span><span class="play">${ICON_PLAY}</span></div>
    <div class="meta"><div class="txt"><b><i>${String(i + 1).padStart(2, '0')}</i>${v.name}</b><p>${v.desc}</p></div><button class="again" title="Запустить заново" aria-label="Запустить заново">${ICON_AGAIN}</button></div>`;
  grid.appendChild(card);
  const stage = card.querySelector('.stage');
  const c = { v, stage, s: {}, start: null, seed: i * 13.7, visible: false, w: 0, h: 0 };
  if (v.gl || v.canvas) {
    const cv = document.createElement('canvas');
    cv.className = 'fx';
    stage.prepend(cv);
    c.cv = cv;
    if (v.gl) c.draw = makeGL(cv, v.gl);
    else c.ctx = cv.getContext('2d');
  } else v.dom.init(c.s, stage);
  card.querySelector('.again').onclick = () => restart(c);
  return c;
});

function restart(c) {
  c.start = performance.now();
  if (c.v.canvas) { c.s = {}; c.inited = false; }
}

const DPR = Math.min(2, window.devicePixelRatio || 1);
const ro = new ResizeObserver((es) => {
  for (const e of es) {
    const c = cards.find((x) => x.stage === e.target);
    if (!c || !c.cv) continue;
    c.w = Math.round(e.contentRect.width * DPR);
    c.h = Math.round(e.contentRect.height * DPR);
    c.cv.width = c.w; c.cv.height = c.h;
    if (c.v.canvas && c.inited && c.s.resize) c.s.resize(c.w, c.h);
  }
});
const io = new IntersectionObserver((es) => es.forEach((e) => { const c = cards.find((x) => x.stage === e.target); if (c) c.visible = e.isIntersecting; }), { rootMargin: '100px' });
cards.forEach((c) => { ro.observe(c.stage); io.observe(c.stage); });

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const c of cards) {
    if (!c.visible) continue;
    if (c.start === null) c.start = now; // цикл начинается, когда карточку стало видно
    let lt = (now - c.start) / 1000;
    if (lt < 0) lt = 0;
    if (lt > GEN + REV + HOLD + OUT) { restart(c); c.start = now; lt = 0; }
    const p = Math.min(1, lt / GEN);
    const rp = lt < GEN ? 0 : Math.min(1, ease((lt - GEN) / REV));
    const out = lt > GEN + REV + HOLD ? (lt - GEN - REV - HOLD) / OUT : 0;
    const q = rp; // для анимации: насколько уже проявился результат
    const st = c.stage.style;
    st.setProperty('--rp', rp.toFixed(3));
    st.setProperty('--o', (1 - out).toFixed(3));
    const fl = c.v.reveal === 'r-flash' && lt >= GEN ? (rp < 0.15 ? rp / 0.15 : Math.max(0, 1 - (rp - 0.15) / 0.5)) : 0;
    st.setProperty('--fl', fl.toFixed(3));
    c.stage.classList.toggle('done', rp >= 1 && out === 0);
    const t = now / 1000 + c.seed;
    if (c.draw) c.draw(t, p, q);
    else if (c.ctx && c.w) {
      if (!c.inited) { c.v.canvas.init(c.s, c.w, c.h); c.inited = true; c.ctx.fillStyle = '#0B0E26'; c.ctx.fillRect(0, 0, c.w, c.h); }
      c.v.canvas.frame(c.s, c.ctx, c.w, c.h, t, p, q, DPR, dt);
    } else if (c.v.dom) c.v.dom.frame(c.s, c.stage, t, p, q);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- переключатели ---------- */
document.querySelectorAll('[data-seg]').forEach((seg) => {
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    if (seg.dataset.seg === 'fmt') {
      document.body.dataset.fmt = b.dataset.v;
      cards.forEach((c) => c.stage.style.setProperty('--ar', b.dataset.v));
    } else {
      MODE = b.dataset.v;
      cards.forEach((c) => c.stage.classList.toggle('video', MODE === 'video'));
    }
  });
});
document.querySelector('[data-restart-all]').onclick = () => cards.forEach((c) => restart(c));
window.__cards = cards;
