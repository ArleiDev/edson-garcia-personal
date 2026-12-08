(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Títulos palavra por palavra ---------- */
  // envolve cada palavra em <span class="w"><span>…</span></span>, preservando <br> e .hl
  const splitEl = (el) => {
    let i = 0;
    const walk = (node, hl) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'w' + (hl ? ' w--hl' : '');
            w.style.setProperty('--i', i++);
            const inner = document.createElement('span');
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n, hl || n.classList.contains('hl'));
        }
      });
    };
    walk(el, false);
  };
  const splitTitles = [...document.querySelectorAll('[data-split]')];
  splitTitles.forEach(splitEl);
  const heroTitle = document.querySelector('.hero__title');

  /* ---------- Loader → hero ---------- */
  const loader = document.getElementById('loader');
  const ready = () => { root.classList.add('is-ready'); heroTitle && heroTitle.classList.add('split-in'); };

  if (root.classList.contains('intro') && loader) {
    const MIN = reduced ? 500 : 1650; // tempo da logo se montar
    const MAX = 4000;                 // nunca prende o visitante
    let start = performance.now();
    // só começa a montar a logo quando as 3 peças já carregaram (máx. 0,8s)
    const pieces = [...loader.querySelectorAll('img')].map(img =>
      img.complete && img.naturalWidth ? Promise.resolve()
        : new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }));
    const go = Promise.race([Promise.all(pieces), new Promise(r => setTimeout(r, 800))]).then(() => {
      start = performance.now();
      loader.classList.add('go');
    });
    const heroImg = document.querySelector('.hero__media img');
    const assets = Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      heroImg && !heroImg.complete ? new Promise(r => { heroImg.onload = heroImg.onerror = r; }) : Promise.resolve()
    ]);
    let done = false;
    const leave = () => {
      if (done) return; done = true;
      sessionStorage.setItem('eg-intro', '1');
      loader.classList.add('is-out');
      // a hero entra enquanto a cortina ainda está subindo (sobreposição, não fila)
      setTimeout(ready, reduced ? 0 : 420);
      setTimeout(() => loader.remove(), reduced ? 400 : 1100);
    };
    Promise.all([go, Promise.race([assets, new Promise(r => setTimeout(r, MAX))])]).then(() => {
      const wait = Math.max(0, MIN - (performance.now() - start));
      setTimeout(leave, wait);
    });
    // clique/tecla pula a intro
    loader.addEventListener('click', leave);
    window.addEventListener('keydown', leave, { once: true });
  } else {
    requestAnimationFrame(ready);
  }

  /* ---------- Header ---------- */
  const header = document.getElementById('header');
  const wa = document.querySelector('.wa-float');
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 20);
    wa && wa.classList.toggle('is-visible', y > window.innerHeight * 0.6);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Menu mobile ---------- */
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('nav');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Filtro dos planos (cards aparecem juntos, sem stagger) ---------- */
  const filters = [...document.querySelectorAll('.filter')];
  const cards = [...document.querySelectorAll('#planGrid .pcard')];
  filters.forEach(btn => btn.addEventListener('click', () => {
    if (btn.classList.contains('is-active')) return;
    const f = btn.dataset.filter;
    filters.forEach(b => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.type.split(' ').includes(f);
      c.classList.toggle('is-hidden', !show);
      c.classList.remove('is-entering');
      if (show && !reduced) { void c.offsetWidth; c.classList.add('is-entering'); }
    });
  }));

  /* ---------- Formulário → WhatsApp ---------- */
  const form = document.getElementById('startForm');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.nome.value.trim();
    const obj = form.objetivo.value;
    const msg = `Olá Edson! Meu nome é ${nome}. Vim pelo site e meu objetivo é: ${obj}.`;
    window.open('https://wa.me/554796865411?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });

  /* ---------- Parallax + texto gigante horizontal (um único rAF) ---------- */
  const para = [...document.querySelectorAll('[data-parallax]')];
  const rows = [...document.querySelectorAll('[data-scrollx]')];
  if (!reduced && (para.length || rows.length)) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      para.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const d = (vh / 2 - (r.top + r.height / 2)) * parseFloat(el.dataset.parallax);
        el.style.transform = `translate3d(0, ${d.toFixed(1)}px, 0)`;
      });
      rows.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const p = (vh - r.top) / (vh + r.height); // 0 → 1 enquanto atravessa a tela
        el.style.transform = `translate3d(${(p * 28 * parseFloat(el.dataset.scrollx)).toFixed(2)}vw, 0, 0)`;
      });
    };
    const onFrame = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    update();
    window.addEventListener('scroll', onFrame, { passive: true });
    window.addEventListener('resize', onFrame);
  }

  /* ---------- Títulos de seção: palavras sobem ao entrar na tela ---------- */
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('split-in'); so.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    splitTitles.filter(t => t !== heroTitle).forEach(t => so.observe(t));
  } else {
    splitTitles.forEach(t => t.classList.add('split-in'));
  }

  /* ---------- Reveal no scroll (atrasos decrescentes por grupo) ---------- */
  const items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('is-in')); return; }
  const steps = [0, 90, 160, 210, 250, 280, 300];
  const groups = new Map();
  items.forEach(el => {
    const g = el.parentElement;
    const i = groups.get(g) || 0;
    groups.set(g, i + 1);
    el.style.setProperty('--d', (steps[i] ?? 300) + 'ms');
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  items.forEach(el => io.observe(el));
})();
