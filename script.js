{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const GLYPHS = '▓▒░<>/\\[]_|&#*+=';
  const rand = s => s[Math.floor(Math.random() * s.length)];
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* storage: browser storage when allowed, plus a private per-viewer cloud copy on claude.ai
     (the claude.ai frame blocks localStorage, which is why progress used to reset on refresh) */
  const mem = {};
  const cloud = {
    doc: null, ready: false, q: Promise.resolve(), t: 0,
    save() {
      if (!this.ready || !this.doc) return;
      clearTimeout(this.t);
      this.t = setTimeout(() => {
        const payload = { eggs: store.get('eggs') || '', theme: store.get('theme') || 'default', snake: +(store.get('snake-best') || 0) };
        this.q = this.q.then(() => this.doc.set(payload)).catch(() => {});
      }, 400);
    }
  };
  const store = {
    get(k) { try { const v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {} return k in mem ? mem[k] : null; },
    set(k, v) { mem[k] = String(v); try { localStorage.setItem(k, v); } catch (e) {} cloud.save(); }
  };

  /* ================= clock ================= */
  // the visitor's own local time
  const tz = (() => { const o = -new Date().getTimezoneOffset(), a = Math.abs(o); return `UTC${o >= 0 ? '+' : '−'}${pad(Math.floor(a / 60))}:${pad(a % 60)}`; })();
  document.querySelectorAll('[data-tz]').forEach(e => e.textContent = tz);
  const tick = () => {
    const d = new Date();
    const t = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
    document.querySelectorAll('[data-clock]').forEach(e => e.textContent = t);
    document.querySelectorAll('[data-date]').forEach(e => e.textContent = `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`);
  };
  tick(); const clockTimer = setInterval(tick, 47);

  /* ================= scramble ================= */
  const scramble = (el, text, dur = 500) => {
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / dur), n = Math.floor(p * text.length);
      el.textContent = text.slice(0, n) + [...text.slice(n)].map(c => c === ' ' ? ' ' : rand(GLYPHS)).join('');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  document.querySelectorAll('[data-scramble]').forEach(a => {
    const t = a.textContent;
    a.addEventListener('mouseenter', () => !reduce && scramble(a, t, 380));
  });

  let arcadeReady = false;
  /* ================= toast + eggs ================= */
  const toastEl = document.querySelector('.toast');
  let toastT;
  const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); };
  const EGGS = {
    terminal: ['found the terminal', 'press ` anywhere'],
    sudo: ['sudo hire santhosh', 'the terminal respects authority'],
    snake: ['ate 5 bugs in snake', 'type snake in the terminal'],
    konami: ['konami code', '↑↑↓↓←→←→BA'],
    console: ['beat bug hunt', 'open devtools, read the console'],
    source: ['read the source', 'view source, top of the file'],
    pipeline: ['won pipeline panic', 'arcade, game 01'],
    ground: ['won ground truth', 'arcade, game 02'],
    match: ['won stack match', 'arcade, game 03'],
    dosa: ['ordered the dosa', 'ask the terminal what to eat in banglore']
  };
  const TOTAL = Object.keys(EGGS).length;
  document.querySelectorAll('[data-eggs-total]').forEach(e => e.textContent = TOTAL);
  const found = new Set((store.get('eggs') || '').split(',').filter(k => EGGS[k]));
  const eggCount = document.querySelector('[data-eggs]');
  const paintEggs = () => { eggCount.textContent = found.size; };
  paintEggs();
  const award = id => {
    if (!EGGS[id] || found.has(id)) return;
    found.add(id); store.set('eggs', [...found].join(',')); paintEggs();
    toast(`egg found ${found.size}/${TOTAL} · ${EGGS[id][0]}`);
    if (found.size === TOTAL) setTimeout(() => toast(`all ${TOTAL} found. you should probably hire me.`), 3400);
    if (arcadeReady) arcade.paint();
  };

  /* ================= architrex illustration (theme-aware, drawn in code) ================= */
  const ARCH_SVG = (() => {
    const N = [
      ['client', 'Client', 30, 214, 112], ['api', 'API gateway', 196, 214, 140],
      ['auth', 'Auth', 406, 94, 118], ['canvas', 'Canvas svc', 406, 214, 118], ['worker', 'Worker', 406, 334, 118],
      ['cache', 'Cache', 604, 94, 118], ['db', 'Database', 604, 214, 118, 1], ['queue', 'Queue', 604, 334, 118]
    ];
    const box = ([id, t, x, y, w, hot]) => `<g class="an${hot ? ' an--hot' : ''}">
      <rect x="${x + 3}" y="${y + 3}" width="${w}" height="52" class="an__sh"/>
      <rect x="${x}" y="${y}" width="${w}" height="52"/>
      <path d="M${x + 2} ${y + 4} L${x + w - 3} ${y + 1} M${x + 1} ${y + 50} L${x + w - 2} ${y + 53}" class="an__sketch"/>
      <text x="${x + w / 2}" y="${y + 31}">${t}</text></g>`;
    const E = ['M142 240 H194', 'M336 240 H370 V120 H404', 'M336 240 H404', 'M336 240 H370 V360 H404',
      'M524 120 H602', 'M524 240 H602', 'M524 360 H602', 'M465 334 V268'];
    return `<svg class="arch" viewBox="0 0 760 475" role="img" aria-label="Sketch of a system architecture on a canvas: client, API gateway, services, cache, database and queue, with an AI assistant flagging the database as a single point of failure">
  <defs>
    <pattern id="arch-dots" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" class="arch__dot"/></pattern>
    <marker id="arch-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="arch__ah"/></marker>
  </defs>
  <rect width="760" height="475" fill="url(#arch-dots)"/>
  <g class="arch__chrome"><rect x="16" y="14" width="228" height="26" rx="2"/><text x="28" y="31">◇ checkout-service.arch · main</text>
    <text x="744" y="31" text-anchor="end">● live · 2</text></g>
  <rect x="384" y="72" width="160" height="336" class="arch__group"/><text x="392" y="66" class="arch__glabel">services</text>
  ${E.map(d => `<path d="${d}" class="ae" marker-end="url(#arch-ah)"/>`).join('')}
  ${E.slice(0, 7).map((d, i) => `<path d="${d}" class="ae ae--pulse" style="animation-delay:${(i * .37).toFixed(2)}s"/>`).join('')}
  ${N.map(box).join('')}
  <circle cx="722" cy="214" r="7" class="arch__flag"/><text x="722" y="218" class="arch__flagt">!</text>
  <g class="arch__cursor"><path d="M0 0 L0 17 L5 12 L9 20 L12 18 L8 11 L15 11 Z"/><rect x="14" y="18" width="40" height="16" rx="2"/><text x="34" y="30">you</text></g>
  <g class="arch__ai">
    <rect x="30" y="300" width="328" height="150" rx="3"/>
    <text x="46" y="326" class="arch__aih">✦ assistant</text>
    <text x="46" y="354">Every write ends at the database,</text>
    <text x="46" y="374">and it has no replica.</text>
    <text x="46" y="404" class="arch__ais">› suggest: add a replica set</text>
    <text x="46" y="428" class="arch__aim">reads 8 components · 8 links</text>
  </g>
</svg>`;
  })();

  /* ================= detail pages ================= */
  const DATA = {
    experience: [
      { id: 'readlens', name: 'ReadLens', role: 'Software Engineer · AI Systems', when: 'Oct 2025 – May 2026',
        line: 'An AI reading platform where people bring what they read and ask questions across all of it. I owned much of the backend and retrieval layer.',
        did: [
          'Built document ingestion pipelines that turn PDFs, web pages and notes into chunked, indexed text for retrieval-augmented generation.',
          'Shipped 10+ REST APIs connecting cloud storage, Kafka, vector search and the backend services, so data moves on events.',
          'Built context-aware chat on vector retrieval, so answers come back with the passages they came from.',
          'Worked across the API service, background workers for long-running jobs and the web app, alongside ML and frontend engineers.'
        ],
        stack: ['Python', 'FastAPI', 'Celery', 'Redis', 'MongoDB', 'S3', 'Kafka', 'BigQuery'],
        term: `<span class="dim">$</span> readlens ingest chapter.pdf
<span class="ok">✓</span> parse      pages → text
<span class="ok">✓</span> chunk      overlapping windows
<span class="ok">✓</span> embed      → vector index
<span class="run">›</span> ask "what did chapter 4 argue?"
  <span class="dim">↳ answer, with cited passages</span>` },
      { id: 'fundgazer', name: 'Fundgazer', role: 'Software Engineer', when: 'Jun 2024 – Aug 2025',
        line: 'The data backbone of a wealth-tech analytics platform: from raw financial feeds to clean, tested numbers that people make investment decisions on.',
        did: [
          'Built ETL pipelines that ingest, validate and join data across several financial systems, with REST APIs to move it securely.',
          'Wrote and ran Apache Airflow DAGs that schedule the pipelines, plus monitoring, logging and data-quality checks in production.',
          'Tuned the database layer with indexes, query rewrites and caching for faster responses under load.',
          'Built services in Python, TypeScript, MongoDB and Redis, with auth and role-based access, on Terraform-managed infrastructure.'
        ],
        stack: ['Python', 'TypeScript', 'Airflow', 'MongoDB', 'Redis', 'Terraform', 'REST'],
        term: `<span class="dim">dag</span> daily_ingest

extract_prices ─┐
extract_trades ─┼─► validate ─► transform ─► load
extract_funds ──┘                    │
                                     └─► features
<span class="ok">✓</span> all tasks green <span class="dim">· retries 0</span>` },
      { id: 'samsung', name: 'Samsung', role: 'Data Engineer Intern', when: 'Oct 2023 – May 2024',
        line: 'Data pipelines for evaluating what large language models write, so research teams could benchmark with numbers they trust.',
        did: [
          'Helped build Python pipelines to ingest, preprocess and validate datasets for benchmarking LLM outputs.',
          'Processed structured and unstructured data for model evaluation, automated reports and QA across test scenarios.',
          'Worked with research teams on dataset quality and workflow automation, which made the evaluation reports more accurate.'
        ],
        stack: ['Python', 'Pandas', 'LLM evaluation', 'Automation'],
        term: `<span class="dim">$</span> eval --suite llm-outputs
<span class="ok">✓</span> ingest     model responses
<span class="ok">✓</span> clean      dedupe · normalize
<span class="ok">✓</span> validate   schema · edge cases
<span class="ok">✓</span> score      against references
<span class="run">›</span> report     → research team` }
    ],
    projects: [
      { id: 'architrex', name: 'Architrex', role: 'AI architecture canvas', when: 'Private repo',
        line: 'A canvas for designing system architecture where the diagram is structured data, so an AI assistant can read it, answer questions and flag weak spots.',
        did: [
          'A visual canvas where components and the links between them are stored as structured data.',
          'An AI assistant that reads the diagram and answers questions about the design.',
          'Built as an API service, background workers, a real-time sync layer and a React front end.',
          'An integration layer so external AI tools can work with saved designs.'
        ],
        stack: ['FastAPI', 'WebSockets', 'Celery', 'MongoDB', 'Redis', 'React'],
        svg: true },
      { id: 'stockpilot', name: 'StockPilot', role: 'Demand forecasting', when: 'github.com/santhoshA06/stockpilot', url: 'https://github.com/santhoshA06/stockpilot',
        line: 'Retail demand forecasting and inventory planning: from raw sales history to a 28-day forecast and a concrete restock order.',
        did: [
          'CSV import with column mapping, atomic validation, conflict detection and idempotent ingestion into DuckDB.',
          'Per-product random forests, compared against a seasonal weekly baseline on a chronological holdout.',
          'A 28-day forecast per product that becomes suggested orders from stock, lead times and safety buffers.',
          'FastAPI backend with documented REST endpoints, React front end, optional Docker.'
        ],
        stack: ['Python', 'FastAPI', 'DuckDB', 'scikit-learn', 'React', 'Docker'],
        img: 'img/stockpilot.webp', w: 1200, h: 833 },
      { id: 'storytelling', name: 'Storytelling with Art', role: 'AI-driven storytelling', when: 'github.com/santhoshA06/Chinese-style-storytelling', url: 'https://github.com/santhoshA06/Chinese-style-storytelling',
        line: 'One line of story in, a storybook out: an LLM writes every scene, a fine-tuned diffusion model paints it in Chinese ink wash.',
        did: [
          'An LLM (Qwen 2.5) writes the storyline and splits it into scenes, each with its own image prompt.',
          'Fine-tuned Stable Diffusion 1.5 with LoRA on ink painting so the style holds across scenes.',
          'Built the dataset prep, BLIP captioning, training and inference scripts.',
          'FastAPI backend and React front end that show the story with its art.'
        ],
        stack: ['PyTorch', 'Diffusers', 'Stable Diffusion', 'LoRA', 'Qwen', 'FastAPI', 'React'],
        grid: ['img/ink_1777575693_scene_2.webp', 'img/ink_1777321044_scene_1.webp', 'img/ink_1777663444_scene_3.webp', 'img/ink_1777661790_scene_1.webp'] },
      { id: 'recommender', name: 'Job Recommender', role: 'Information retrieval', when: 'github.com/santhoshA06/job-recommender', url: 'https://github.com/santhoshA06/job-recommender',
        line: 'Upload a resume and get ranked job postings back. The resume is the query; two retrieval models compete to rank the results.',
        did: [
          'Extracts resume text and builds focused query representations from it.',
          'Retrieves and ranks postings with two models, TF-IDF and BM25, side by side.',
          'Evaluates retrieval quality with standard IR metrics.',
          'FastAPI backend, React front end, and a Streamlit UI for quick experiments.'
        ],
        stack: ['Python', 'TF-IDF', 'BM25', 'FastAPI', 'React', 'Streamlit'],
        term: `<span class="dim">$</span> recommend --resume cv.pdf
<span class="ok">✓</span> extract text
<span class="ok">✓</span> build query
<span class="run">›</span> rank  <span class="dim">tf-idf | bm25</span>
  01 ████████████░░
  02 ██████████░░░░
  03 ████████░░░░░░` },
      { id: 'warehouse', name: 'Cloud Warehouse', role: 'End-to-end ETL on AWS', when: 'Course project · INFO 531 · Fall 2025',
        line: 'A full AWS data pipeline for e-commerce sales: raw CSVs in S3 to a partitioned star schema, SQL in Athena and live dashboards.',
        did: [
          'Landed raw customer, product and interaction CSVs in S3, organised into raw, staging and curated zones.',
          'AWS Glue job in PySpark: renames and trims fields, parses timestamps, drops duplicates.',
          'Star schema with dim_customer, dim_product and fact_interactions, written as Parquet partitioned by year and month.',
          'Queried through Athena; QuickSight dashboards for revenue, interactions and payment methods, plus a Streamlit app for exploring.'
        ],
        stack: ['S3', 'Glue', 'PySpark', 'Parquet', 'Athena', 'Streamlit', 'QuickSight', 'IAM'],
        charts: ['img/qsc-1.webp', 'img/qsc-2.webp', 'img/qsc-3.webp', 'img/qsc-4.webp'] }
    ]
  };
  (() => {
    const main = document.getElementById('main');
    const label = { experience: ['02', 'experience', 'all experience'], projects: ['03', 'project', 'all projects'] };
    Object.entries(DATA).forEach(([sec, items]) => items.forEach((it, i) => {
      const prev = items[(i - 1 + items.length) % items.length], next = items[(i + 1) % items.length];
      const vis = it.svg ? `<div class="detail__vis detail__vis--svg rev">${ARCH_SVG}</div>`
        : it.charts ? `<div class="detail__vis detail__vis--grid detail__vis--charts detail__vis--raw rev">${it.charts.map(g => `<span class="raw raw--chart"><img src="${g}" alt="QuickSight chart" width="900" height="515" loading="lazy"></span>`).join('')}</div>`
        : it.img ? `<div class="detail__vis detail__vis--raw rev"><span class="raw"><img src="${it.img}" alt="${esc(it.name)} screenshot" width="${it.w}" height="${it.h}" loading="lazy"></span></div>`
        : it.grid ? `<div class="detail__vis detail__vis--grid detail__vis--raw rev">${it.grid.map(g => `<span class="raw"><img src="${g}" alt="Ink-wash scene from the storybook" width="768" height="512" loading="lazy"></span>`).join('')}</div>`
        : `<div class="detail__vis detail__vis--term rev" aria-hidden="true"><pre>${it.term}</pre></div>`;
      const meta = sec === 'experience' ? `${esc(it.role)} <span>${esc(it.when)}</span>` : `${esc(it.role)} <span>${esc(it.when)}</span>`;
      const link = it.url ? `<a class="detail__link" href="${it.url}" target="_blank" rel="noopener">View on GitHub <span aria-hidden="true">↗</span></a>` : '';
      main.insertAdjacentHTML('beforeend', `
  <section class="view page detail" data-view="${sec}/${it.id}" aria-labelledby="d-${it.id}">
    <div class="detail__top rev"><a class="back" href="#${sec}">← ${label[sec][2]}</a><p class="kicker">[${label[sec][0]}] · ${label[sec][1]} ${pad(i + 1)}/${pad(items.length)}</p></div>
    <div class="detail__grid">
      <div class="detail__text">
        <h2 id="d-${it.id}" class="glow rev">${esc(it.name)}</h2>
        <p class="detail__meta rev">${meta}</p>
        <p class="detail__line rev">${esc(it.line)}</p>
        <ol class="detail__did rev">${it.did.map(d => `<li>${esc(d)}</li>`).join('')}</ol>
        <div class="detail__foot rev"><p class="detail__stack">${it.stack.map(t => `<span>${esc(t)}</span>`).join('')}</p>${link}</div>
      </div>
      ${vis}
    </div>
    <nav class="detail__nav rev" aria-label="More ${sec}"><a href="#${sec}/${prev.id}">← ${esc(prev.name)}</a><a href="#${sec}/${next.id}">${esc(next.name)} →</a></nav>
  </section>`);
    }));
  })();

  /* ================= router ================= */
  const views = [...document.querySelectorAll('.view')];
  const names = views.map(v => v.dataset.view);
  const order = views.filter(v => v.hasAttribute('data-main')).map(v => v.dataset.view);
  const parentOf = n => n.split('/')[0];
  views.forEach(v => v.querySelectorAll('.rev').forEach((e, i) => e.style.setProperty('--i', i)));
  const wipe = document.querySelector('.wipe');
  const wipeText = wipe.querySelector('pre');
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const pageNum = document.querySelector('[data-page-num]');
  let current = null, booted = false, switching = false;

  const activate = name => {
    current = name;
    document.body.dataset.page = parentOf(name);
    views.forEach(v => {
      const on = v.dataset.view === name;
      v.classList.toggle('active', on); v.classList.remove('shown');
      v.inert = !on; v.setAttribute('aria-hidden', String(!on));
      if (on && v.classList.contains('page')) v.scrollTop = 0;
    });
    navLinks.forEach(a => a.dataset.nav === parentOf(name) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    pageNum.textContent = pad(order.indexOf(parentOf(name)) + 1);
    document.title = (name === 'home' ? '' : (document.querySelector(`[data-view="${name}"] h2`) || {}).textContent + ' · ') + 'Santhosh Adavala · Software, AI & Data Engineer';
    if (arcadeReady && name !== 'arcade') arcade.close();
    if (booted) requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector(`[data-view="${name}"]`).classList.add('shown')));
    particles.run(name === 'home');
  };
  const alias = n => String(n).replace(/^work(\/|$)/, 'experience$1');
  const show = (name, instant) => {
    name = alias(name);
    if (!names.includes(name)) name = 'home';
    if (name === current || switching) return;
    if (instant || reduce || current === null) { activate(name); return; }
    switching = true;
    wipeText.textContent = Array.from({ length: 2400 }, () => rand(GLYPHS + '      ')).join('');
    wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go');
    setTimeout(() => activate(name), 300);
    setTimeout(() => { switching = false; }, 640);
  };
  const go = name => { if (location.hash.slice(1) !== name) location.hash = name; else show(name); };
  addEventListener('hashchange', () => show(decodeURIComponent(location.hash.slice(1))));
  // arrows: between pages, or between items when inside a job / project page (no scroll paging: navigation is by click)
  const step = dir => {
    const par = parentOf(current);
    const list = current.includes('/') ? names.filter(n => n.startsWith(par + '/')) : order;
    const i = list.indexOf(current);
    const n = current.includes('/') ? list[(i + dir + list.length) % list.length] : list[Math.max(0, Math.min(list.length - 1, i + dir))];
    if (n !== current) go(n);
  };

  /* ================= boot ================= */
  const boot = document.getElementById('boot');
  const enter = boot.querySelector('.boot__enter');
  const log = boot.querySelector('.boot__log');
  let seen = false;
  try { seen = sessionStorage.getItem('booted') === '1'; } catch (e) {}
  const finishBoot = () => {
    if (booted) return;
    booted = true;
    boot.classList.add('is-gone');
    try { sessionStorage.setItem('booted', '1'); } catch (e) {}
    setTimeout(() => { boot.remove(); clearInterval(clockTimer); }, 900);
    document.querySelector(`[data-view="${current}"]`).classList.add('shown');
  };
  if (reduce || seen) { boot.remove(); booted = true; }
  else {
    const lines = [
      'santhosh@adavala:~$ ./boot --portfolio',
      '[ ok ] ingest   resume, repos, letters',
      '[ ok ] embed    3 roles, 5 projects, 3 games',
      '[ ok ] index    only the good parts',
      '[ ok ] serve    127.0.0.1 → you'
    ];
    const out = []; let i = 0;
    const bar = p => `[${'█'.repeat(Math.round(p * 24)).padEnd(24, '░')}] ${pad(Math.round(p * 100), 3)}%`;
    const render = (extra = '') => { log.innerHTML = out.map(l => esc(l).replace(/^\[ ok \]/, '<b>[ ok ]</b>')).join('\n') + esc(extra); };
    const nextLine = () => {
      if (i >= lines.length) {
        let p = 0;
        const fill = setInterval(() => {
          p = Math.min(1, p + 0.07); render('\n' + bar(p));
          if (p >= 1) { clearInterval(fill); out.push(bar(1), '[ ok ] ready — press enter'); render(); enter.disabled = false; enter.focus({ preventScroll: true }); }
        }, 45);
        return;
      }
      const text = lines[i++], s = performance.now();
      const st = now => {
        const p = Math.min(1, (now - s) / 260), n = Math.floor(p * text.length);
        render('\n' + text.slice(0, n) + [...text.slice(n, n + 8)].map(() => rand(GLYPHS)).join(''));
        if (p < 1) requestAnimationFrame(st); else { out.push(text); render(); setTimeout(nextLine, 90); }
      };
      requestAnimationFrame(st);
    };
    setTimeout(nextLine, 300);
    enter.addEventListener('click', finishBoot);
  }

  /* ================= particle portrait ================= */
  const particles = (() => {
    const hero = document.querySelector('.hero');
    const cv = hero.querySelector('.field');
    const ctx = cv.getContext('2d');
    const map = new Image();
    let W, H, P = [], pcx = 0, pcy = 0, mx = -1e4, my = -1e4, holding = false, raf = null, running = false, ready = false, t = 0;
    const sample = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = W < 900;
      const usePhoto = map.complete && map.naturalWidth > 0;
      const ar = usePhoto ? map.naturalWidth / map.naturalHeight : 1.15;
      // phones: fit the portrait into the gap between the name block and the headline
      let mTop = 0, mBot = H;
      if (mobile) {
        const cr = cv.getBoundingClientRect(), idb = hero.querySelector('.hero__id').getBoundingClientRect(), tg = hero.querySelector('.hero__tags').getBoundingClientRect();
        mTop = idb.bottom - cr.top + 10; mBot = tg.top - cr.top - 10;
      }
      const bh = mobile ? Math.max(60, mBot - mTop) : H * 0.88;
      let bw = bh * ar; if (bw > W * (mobile ? 0.95 : 0.46)) bw = W * (mobile ? 0.95 : 0.46);
      const bhh = bw / ar;
      // desktop: hug the right side, just left of the page menu
      const navw = Math.min(210, Math.max(160, W * .13)), padX = Math.min(32, Math.max(16, W * .024));
      const bx = mobile ? (W - bw) / 2 : W - padX - navw - 24 - bw;
      const by = mobile ? mTop + Math.max(0, (mBot - mTop - bhh) / 2) : (H - bhh) / 2;
      pcx = bx + bw / 2; pcy = by + bhh / 2;
      const stp = Math.max(3, Math.round(Math.sqrt((bw * bhh) / (usePhoto ? 26000 : 9000))));
      const sw = Math.ceil(bw / stp), sh = Math.ceil(bhh / stp);
      const off = document.createElement('canvas'); off.width = sw; off.height = sh;
      const o = off.getContext('2d', { willReadFrequently: true });
      if (usePhoto) o.drawImage(map, 0, 0, sw, sh);
      else { o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.font = `700 ${sh * 0.62}px "Inter Tight", system-ui, sans-serif`; o.fillText('SA', sw / 2, sh / 2); }
      const d = o.getImageData(0, 0, sw, sh).data;
      P = [];
      for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
        const k = (y * sw + x) * 4, lum = (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255 * (d[k + 3] / 255);
        if (lum < 0.1 || Math.random() > Math.pow(lum, 1.05) * 1.25) continue;
        const hx = bx + x * stp + (Math.random() - .5) * stp * .6, hy = by + y * stp + (Math.random() - .5) * stp * .6;
        P.push({ hx, hy, x: hx + (Math.random() - .5) * W * .8, y: hy + (Math.random() - .5) * H * .8, vx: 0, vy: 0, a: Math.min(1, 0.1 + Math.pow(lum, 1.7) * 1.25), s: lum > .65 ? 2 : lum > .35 ? 1.6 : 1.2, ph: Math.random() * 6.28 });
      }
      for (let n = 0; n < (mobile ? 140 : 380); n++) {
        const hx = Math.random() * W, hy = Math.random() * H;
        P.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, a: Math.random() * .25, s: 1, ph: Math.random() * 6.28, dust: 1 });
      }
      for (const p of P) p.q = Math.max(1, Math.round(p.a * 10));
      P.sort((a, b) => a.q - b.q);
      colour();
      ready = true;
    };
    const colour = () => {
      const acc = getComputedStyle(root).getPropertyValue('--acc-rgb').trim() || '200,255,62';
      const fg = root.dataset.theme === 'ink' ? '239,233,221' : '233,233,228';
      for (const p of P) { const q = p.q; p.c = `rgba(${fg},${q / 10})`; p.dc = `rgba(${acc},${q / 10})`; p.hc = `rgba(${acc},${Math.min(1, q / 10 + .3)})`; }
    };
    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, W, H);
      const dev = root.classList.contains('dev');
      // same radius as the headline spotlight: clamp(90px, 9vw, 150px)
      const cx = pcx, cy = pcy, R = W < 900 ? 70 : 110;
      let cur = '';
      for (const p of P) {
        if (holding && !p.dust) { const dx = p.x - cx, dy = p.y - cy, dd = Math.hypot(dx, dy) || 1; p.vx += dx / dd * 0.9 + (Math.random() - .5); p.vy += dy / dd * 0.9 + (Math.random() - .5); }
        else {
          const k = p.dust ? .002 : .045;
          p.vx += (p.hx + Math.sin(t + p.ph) * (p.dust ? 14 : .6) - p.x) * k;
          p.vy += (p.hy + Math.cos(t * .8 + p.ph) * (p.dust ? 10 : .6) - p.y) * k;
        }
        const dx = p.x - mx, dy = p.y - my, dist = Math.hypot(dx, dy);
        let hot = 0;
        if (dist < R) { const f = 1 - dist / R; hot = f; p.vx += dx / (dist || 1) * f * 3.2; p.vy += dy / (dist || 1) * f * 3.2; }
        p.vx *= .86; p.vy *= .86; p.x += p.vx; p.y += p.vy;
        const col = hot > .05 || p.vx * p.vx + p.vy * p.vy > 9 ? p.hc : dev ? p.dc : p.c;
        if (col !== cur) { ctx.fillStyle = col; cur = col; }
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      raf = running && !reduce ? requestAnimationFrame(draw) : null;
    };
    hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { mx = my = -1e4; holding = false; });
    hero.addEventListener('pointerdown', () => { holding = true; });
    addEventListener('pointerup', () => { holding = false; });
    let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { sample(); if (reduce) settle(); }, 150); });
    const settle = () => { for (const p of P) { p.x = p.hx; p.y = p.hy; } draw(); };
    const start = () => { sample(); if (reduce) settle(); else if (running && !raf) raf = requestAnimationFrame(draw); };
    map.onload = start;
    map.onerror = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
    map.src = 'img/me-map.png';
    return { run(on) { running = on; if (on && ready && !raf && !reduce) raf = requestAnimationFrame(draw); }, colour() { colour(); if (reduce && ready) draw(); } };
  })();

  /* ================= data-science background =================
     three drifting clusters of points (k-means style, with × centroids), a nearest-neighbour
     graph linking close points, links to the cursor, and two density curves along the bottom */
  function dataScene(cv) {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, pts = [], cents = [], t = 0, mx = -1e4, my = -1e4, raf = null, lit = 0;
    const SK = [
      ['PyTorch', 'RAG', 'Stable Diffusion', 'LoRA', 'Qwen', 'scikit-learn', 'TF-IDF', 'BM25', 'Diffusers', 'LLM evaluation'],
      ['Airflow', 'Kafka', 'PySpark', 'Glue', 'Athena', 'S3', 'Parquet', 'DuckDB', 'BigQuery', 'Pandas', 'QuickSight', 'Streamlit'],
      ['Python', 'FastAPI', 'TypeScript', 'Redis', 'MongoDB', 'Celery', 'React', 'WebSockets', 'Docker', 'Terraform', 'REST', 'IAM', 'Automation']
    ];
    const GROUP = ['ML · AI', 'DATA', 'BACKEND'];
    const ITEMS = [...DATA.experience, ...DATA.projects];
    // which stack is lit: the job / project you are reading, otherwise a slow tour through all of them
    let tour = 0, tourAt = 0;
    let prevLit = null;
    const litItem0 = now => {
      const h = decodeURIComponent(location.hash.slice(1)).replace(/^work/, 'experience'), id = h.split('/')[1];
      const open = id && ITEMS.find(x => x.id === id);
      if (open) return open;
      if (now - tourAt > 7000) { tourAt = now; tour = (tour + 1) % ITEMS.length; }
      return ITEMS[tour];
    };
    const litItem = now => { const it = litItem0(now); if (it !== prevLit) { prevLit = it; lit = 0; } return it; };
    const accRGB = () => getComputedStyle(root).getPropertyValue('--acc-rgb').trim() || '200,255,62';
    const pal = () => [accRGB(), '120,150,255', '233,233,228'];
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 700 ? 40 : W < 1300 ? 64 : 84;
      cents = [[.22, .3], [.62, .68], [.82, .26]].map(([x, y], k) => ({ bx: x, by: y, x: x * W, y: y * H, k, ph: k * 2.1 }));
      pts = Array.from({ length: n }, (_, i) => { const c = cents[i % 3], a = Math.random() * 6.28, r = (Math.random() ** .6) * Math.min(W, H) * .2;
        return { c, ox: Math.cos(a) * r, oy: Math.sin(a) * r * .8, x: c.x, y: c.y, ph: Math.random() * 6.28, s: Math.random() * 1.4 + 1.1 }; });
      // skill constellations: each cluster is a skill group; spread its labelled stars evenly (golden-angle spiral)
      const R = Math.min(W, H) * .2, per = Math.floor(n / 3);
      SK.forEach((names, k) => {
        const mine = pts.filter(p => p.c.k === k), m = Math.min(names.length, mine.length, W < 700 ? 6 : 99);
        for (let j = 0; j < m; j++) { const a = j * 2.39996 + k, r = R * Math.sqrt((j + .6) / (m + .6)); Object.assign(mine[j], { ox: Math.cos(a) * r, oy: Math.sin(a) * r * .8, skill: names[j], s: 1.8 }); }
        void per;
      });
      lit = 0;
    };
    const draw = () => {
      t += .004;
      ctx.clearRect(0, 0, W, H);
      const P = pal();
      for (const c of cents) { c.x = (c.bx + Math.sin(t * .9 + c.ph) * .05) * W; c.y = (c.by + Math.cos(t * .7 + c.ph) * .05) * H; }
      for (const p of pts) { p.x = p.c.x + p.ox + Math.sin(t * 3 + p.ph) * 14; p.y = p.c.y + p.oy + Math.cos(t * 2.4 + p.ph) * 10; }
      // nearest-neighbour graph
      const L = Math.min(150, W * .11);
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < L) { ctx.strokeStyle = `rgba(${a.c === b.c ? P[a.c.k] : '233,233,228'},${(1 - d / L) * .14})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      // links to the cursor
      for (const p of pts) { const d = Math.hypot(p.x - mx, p.y - my); if (d < 200) { ctx.strokeStyle = `rgba(${P[0]},${(1 - d / 200) * .35})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.stroke(); } }
      // points, coloured by cluster
      for (const p of pts) { ctx.fillStyle = `rgba(${P[p.c.k]},.55)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); }
      // skill constellations
      const item = litItem(performance.now()), on = new Set(item.stack);
      lit = Math.min(1, lit + .02);
      const stars = pts.filter(p => p.skill && on.has(p.skill));
      ctx.lineWidth = 1;
      for (const a of stars) {   // join each lit star to its nearest lit neighbour
        let best = null, bd = 1e9; for (const b of stars) { if (a === b) continue; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < bd) { bd = d; best = b; } }
        if (best) { ctx.strokeStyle = `rgba(${P[0]},${.32 * lit})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(best.x, best.y); ctx.stroke(); }
      }
      ctx.font = '400 10px "JetBrains Mono", monospace'; ctx.textBaseline = 'middle';
      for (const p of pts) {
        if (!p.skill) continue;
        const hot = on.has(p.skill), near = Math.hypot(p.x - mx, p.y - my) < 90;
        if (hot) { ctx.fillStyle = `rgba(${P[0]},${.9 * lit})`; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 6.283); ctx.fill();
          ctx.strokeStyle = `rgba(${P[0]},${.25 * lit})`; ctx.beginPath(); ctx.arc(p.x, p.y, 8 + Math.sin(t * 20 + p.ph) * 1.5, 0, 6.283); ctx.stroke(); }
        ctx.fillStyle = hot ? `rgba(${P[0]},${.85 * lit})` : `rgba(233,233,228,${near ? .55 : .16})`;
        ctx.fillText(p.skill.toUpperCase(), p.x + 8, p.y);
      }
      ctx.textBaseline = 'alphabetic';
      for (const c of cents) { ctx.fillStyle = `rgba(${P[c.k]},.3)`; ctx.fillText(GROUP[c.k], c.x + 12, c.y - 12); }
      if (stars.length) {   // small caption naming whose stack this is
        const sx = stars.reduce((a, p) => a + p.x, 0) / stars.length, sy = Math.min(...stars.map(p => p.y));
        ctx.fillStyle = `rgba(233,233,228,${.4 * lit})`; ctx.textAlign = 'center'; ctx.fillText(`${item.name.toUpperCase()} · STACK`, sx, sy - 22); ctx.textAlign = 'left';
      }
      // centroids
      ctx.lineWidth = 1.5;
      for (const c of cents) { ctx.strokeStyle = `rgba(${P[c.k]},.5)`; ctx.beginPath(); ctx.moveTo(c.x - 6, c.y - 6); ctx.lineTo(c.x + 6, c.y + 6); ctx.moveTo(c.x + 6, c.y - 6); ctx.lineTo(c.x - 6, c.y + 6); ctx.stroke();
        ctx.strokeStyle = `rgba(${P[c.k]},.08)`; ctx.beginPath(); ctx.arc(c.x, c.y, Math.min(W, H) * .2, 0, 6.283); ctx.stroke(); }
      // two density curves along the bottom
      const base = H - Math.max(70, H * .1), amp = H * .16;
      [[.3 + Math.sin(t) * .03, .11, P[0]], [.66 + Math.cos(t * .8) * .03, .14, P[1]]].forEach(([mu, sd, col]) => {
        ctx.beginPath(); ctx.moveTo(0, base);
        for (let x = 0; x <= W; x += 8) { const z = (x / W - mu) / sd; ctx.lineTo(x, base - Math.exp(-.5 * z * z) * amp); }
        ctx.lineTo(W, base); ctx.closePath();
        const g = ctx.createLinearGradient(0, base - amp, 0, base); g.addColorStop(0, `rgba(${col},.08)`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = `rgba(${col},.22)`; ctx.lineWidth = 1; ctx.stroke();
      });
      raf = reduce || document.hidden ? null : requestAnimationFrame(draw);
    };
    size(); draw();
    let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { size(); if (!raf) draw(); }, 150); });
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf && !reduce) raf = requestAnimationFrame(draw); });
  }

  /* ================= ambient background + home extras ================= */
  {
    const amb = document.querySelector('.ambient');
    let ax = 50, ay = 40, pend = false;
    addEventListener('pointermove', e => {
      ax = e.clientX / innerWidth * 100; ay = e.clientY / innerHeight * 100;
      if (!pend) { pend = true; requestAnimationFrame(() => { amb.style.setProperty('--ax', ax + '%'); amb.style.setProperty('--ay', ay + '%'); pend = false; }); }
    }, { passive: true });
    dataScene(amb.querySelector('.ambient__data'));
  }

  /* ================= home text spotlight ================= */
  {
    const hero = document.querySelector('.hero'), spots = [...hero.querySelectorAll('.spot')];
    hero.addEventListener('pointermove', e => spots.forEach(el => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
      el.classList.add('is-lit');
    }));
    hero.addEventListener('pointerleave', () => spots.forEach(el => el.classList.remove('is-lit')));
  }

  /* ================= top bar height → page offset (phones and narrow frames) ================= */
  {
    const bar = document.querySelector('.hud--top');
    const set = () => root.style.setProperty('--navh', bar.offsetHeight + 'px');
    if ('ResizeObserver' in window) new ResizeObserver(set).observe(bar); else addEventListener('resize', set);
    set();
  }

  /* ================= About: shrink the photos until the page fits the screen ================= */
  {
    const v = document.getElementById('about');
    const fit = () => {
      v.style.removeProperty('--ph'); v.style.overflowY = '';
      if (innerWidth <= 900) return;
      const img = v.querySelector('.life__photos .polaroid__img');
      // the lowest piece of content must stay above the footer band (the page's bottom padding)
      // (offsetTop/offsetHeight ignore the tilt and entrance transforms, so this measures the real layout)
      const grid = v.querySelector('.about__top');
      const over = () => { const limit = v.clientHeight - parseFloat(getComputedStyle(v).paddingBottom);
        return Math.max(...[...grid.children].map(e => e.offsetTop + e.offsetHeight)) - limit; };
      let ph = img.offsetHeight, n = 0;
      while (over() > 0 && ph > 124 && n++ < 40) { ph -= 6; v.style.setProperty('--ph', ph + 'px'); }
      v.style.overflowY = over() > 0 ? 'auto' : '';   // still too short: scroll rather than shrink the photos to stamps
    };
    let ft; addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(fit, 150); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    setTimeout(fit, 400);
  }

  /* ================= resume download =================
     on claude.ai the viewer only lets a page hand over a file through the downloads capability;
     where that is unavailable the link simply opens the PDF */
  {
    const URL_CV = 'files/Santhosh_Adavala_Resume.pdf', NAME = 'Santhosh_Adavala_Resume.pdf';
    let dl = null, blob = null;
    // on its own domain (not inside claude.ai's frame) the buttons are plain downloads
    if (window.top === window) document.querySelectorAll('a[data-cv]').forEach(a => { a.setAttribute('download', NAME); a.removeAttribute('target'); });
    document.addEventListener('click', e => { const a = e.target.closest('a[data-cv]'); if (a && window.top === window) { a.setAttribute('download', NAME); a.removeAttribute('target'); } }, true);
    (async () => {
      try {
        let w = 0; while (!(window.claude && window.claude.use) && w++ < 30) await new Promise(r => setTimeout(r, 100));
        if (!(window.claude && window.claude.use)) return;
        dl = await window.claude.use('downloads');
        if (dl) blob = await (await fetch(URL_CV)).blob();
      } catch (e) { dl = null; }
    })();
    document.addEventListener('click', async e => {
      const a = e.target.closest('a[data-cv]');
      if (!a || !dl || !blob) return;            // no capability: let the link open the PDF
      e.preventDefault();
      try { await dl.save({ filename: NAME, data: blob }); toast('resume saved ↓'); }
      catch (err) {
        const c = err && err.code;
        if (c === 'declined') return;
        if (c === 'rate_limited') { toast('one moment, a save is already open'); return; }
        toast('couldn\'t save here, opening the PDF instead');
        setTimeout(() => { dl = null; a.click(); }, 400);
      }
    });
  }

  /* ================= photo fallback ================= */
  const photo = document.getElementById('me');
  const noPhoto = () => document.body.classList.add('no-photo');
  photo.addEventListener('error', noPhoto);
  if (photo.complete && !photo.naturalWidth) noPhoto();

  /* ================= terminal ================= */
  const term = (() => {
    const el = document.getElementById('term');
    const body = document.getElementById('term-body');
    const form = el.querySelector('.term__in');
    const input = document.getElementById('term-input');
    const cvs = el.querySelector('.term__game');
    let opened = false, greeted = false, hist = [], hi = 0, lastFocus = null, game = null;
    const print = (html, cls) => { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; };
    const api = {
      get open() { return opened; },
      show() {
        if (opened) return;
        opened = true; lastFocus = document.activeElement; el.hidden = false; award('terminal');
        if (!greeted) { greeted = true; print(`<span class="ok">santhosh-os 1.0</span> <span class="dim">· type</span> help <span class="dim">to see what I can do</span>`); }
        setTimeout(() => input.focus(), 20);
      },
      hide() { if (game) game.stop(true); opened = false; el.hidden = true; lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true }); }
    };
    const PROJ = {
      architrex: '#projects/architrex',
      stockpilot: '#projects/stockpilot',
      storytelling: '#projects/storytelling',
      recommender: '#projects/recommender',
      warehouse: '#projects/warehouse',
      readlens: '#experience/readlens',
      fundgazer: '#experience/fundgazer',
      samsung: '#experience/samsung',
      github: 'https://github.com/santhoshA06',
      linkedin: 'https://www.linkedin.com/in/santhosh-adavala'
    };
    const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${esc(t || u)}</a>`;
    const C = {
      help: () => print(
`<span class="ok">navigation</span>   ls · cd &lt;page&gt; · open &lt;job|project&gt;
<span class="ok">about me</span>     whoami · cat resume.txt · resume · stack · contact
<span class="ok">fun</span>          snake · arcade · theme · matrix · eggs · coffee · sudo …
<span class="ok">me, irl</span>      music · interstellar · football · setup · banglore
<span class="ok">shell</span>        clear · history · date · echo · exit`),
      whoami: () => print('santhosh adavala · software, ai & data engineer · from banglore · runs on dosa'),
      ls: a => {
        if (a[0] === 'secrets' || a[0] === 'secrets/') return print('ls: cannot open directory \'secrets\': permission denied', 'err');
        if (['work', 'work/', 'experience', 'experience/'].includes(a[0])) return print(DATA.experience.map(w => w.id).join('  '));
        if (a[0] === 'projects' || a[0] === 'projects/') return print(DATA.projects.map(w => w.id).join('  '));
        print('home/  experience/  projects/  about/  arcade/  contact/  resume.txt  <span class="dim">secrets/</span>');
      },
      cd: a => {
        const t = (a[0] || '~').replace(/\/$/, '');
        const map = { '~': 'home', '..': 'home', '/': 'home' };
        const dest = map[t] || t;
        if (dest === 'secrets') return print('cd: secrets: permission denied. maybe try sudo?', 'err');
        if (!names.includes(dest)) return print(`cd: no such page: ${esc(t)}`, 'err');
        print(`→ ${dest}`, 'dim'); setTimeout(() => { api.hide(); go(dest); }, 250);
      },
      cat: a => {
        const f = a[0] || '';
        if (f === 'resume.txt') return print(
`<span class="ok">readlens</span>    software engineer · ai systems   oct 2025 – may 2026
<span class="ok">fundgazer</span>   software engineer                jun 2024 – aug 2025
<span class="ok">samsung</span>     data engineer intern             oct 2023 – may 2024
<span class="dim">ms data science · university of arizona</span>`);
        if (f.startsWith('secrets')) return print(`cat: ${esc(f)}: permission denied`, 'err');
        print(`cat: ${esc(f) || 'missing operand'}: no such file`, 'err');
      },
      open: a => {
        const k = (a[0] || '').toLowerCase();
        if (!PROJ[k]) return print(`open: try one of: ${Object.keys(PROJ).join(', ')}`, 'err');
        if (PROJ[k][0] === '#') { print(`→ ${k}`, 'dim'); return setTimeout(() => { api.hide(); go(PROJ[k].slice(1)); }, 250); }
        print(`opening ${link(PROJ[k], k)} <span class="dim">(click it, pop-ups are rude)</span>`);
      },
      stack: () => print('python · typescript · fastapi · node · redis · mongodb · postgres · aws · gcp · terraform · airflow · kafka · pytorch'),
      contact: () => print(`email   ${link('mailto:santhu.dataworks@gmail.com', 'santhu.dataworks@gmail.com')}\ngithub  ${link(PROJ.github, 'github.com/santhoshA06')}\nlinked  ${link(PROJ.linkedin, 'in/santhosh-adavala')}`),
      sudo: a => {
        const s = a.join(' ').toLowerCase();
        if (s === 'hire santhosh' || s === 'hire santhosh adavala') {
          print('[sudo] password for recruiter: ********');
          setTimeout(() => print('access granted. excellent decision.', 'ok'), 500);
          setTimeout(() => { award('sudo'); api.hide(); go('contact'); }, 1500);
          return;
        }
        if (s.startsWith('rm')) return print('nice try. this site is grounded, remember?', 'err');
        print('you are not in the sudoers file. this incident will be reported.\nhint: sudo hire santhosh', 'err');
      },
      snake: () => startSnake(),
      arcade: () => { print('→ arcade', 'dim'); setTimeout(() => { api.hide(); go('arcade'); }, 250); },
      theme: a => {
        const t = (a[0] || '').toLowerCase();
        if (!t) return print(Object.keys(THEMES).map(k => `${themeOk(k) ? '<span class="ok">' + k + '</span>' : '<span class="dim">' + k + ' (locked · ' + THEMES[k] + ')</span>'}`).join('\n'));
        if (!(t in THEMES)) return print(`theme: unknown theme ${esc(t)}`, 'err');
        if (!setTheme(t)) return print(`locked. ${THEMES[t]} in the arcade.`, 'err');
        print(`theme → ${t}`, 'ok');
      },
      play: () => startSnake(),
      matrix: () => { root.classList.toggle('dev'); print(root.classList.contains('dev') ? 'dev mode on. run matrix again to leave.' : 'dev mode off.', 'ok'); },
      eggs: () => print(Object.entries(EGGS).map(([k, [name, hint]]) => found.has(k) ? `<span class="ok">[x]</span> ${name}` : `<span class="dim">[ ] ??? · hint: ${hint}</span>`).join('\n') + `\n${found.size}/${TOTAL} found`),
      coffee: () => print('418 i\'m a teapot. but i run on chai.', 'dim'),
      resume: () => print(`resume  <a href="files/Santhosh_Adavala_Resume.pdf" target="_blank" rel="noopener" data-cv>Santhosh_Adavala_Resume.pdf ↓</a>  <span class="dim">(click to download)</span>`),
      cv: () => C.resume(),
      life: () => { print('→ about (scroll-free, the off-the-clock bits are in there)', 'dim'); setTimeout(() => { api.hide(); go('about'); }, 250); },
      music: () => print('now playing  Travis Scott · UTOPIA\n▶ ━━━━━━━━━━━━━●────  side B, on repeat\nvolume: yes', 'ok'),
      utopia: () => C.music(),
      interstellar: () => print('rewatched it. again. still not over the docking scene.\nrewatch count: classified.', 'dim'),
      football: () => print('GOOOOAL ⚽\n(it is football. i will die on this hill.)', 'ok'),
      soccer: () => print('you mean football? 🙂 type football.', 'dim'),
      setup: () => print('┌──────────────┐ ┌─────────┐\n│  main: code  │ │ 2nd:docs│   ♫ music on\n└──────┬───────┘ └────┬────┘\n   the whole productivity system.'),
      banglore: () => { print('best thing in banglore? Rameshwaram Cafe dosa + idli. iykyk.\n(you could also just type dosa)'); },
      bangalore: () => C.banglore(),
      dosa: () => { print('    .-~~~~~~~~~~~~-.\n   (  crispy  dosa  )\n    `-.__________.-`\n\n    + idli, extra chutney\n    rameshwaram cafe · iykyk', 'ok'); award('dosa'); },
      idli: () => C.dosa(),
      vim: () => print('you are now stuck in vim forever. (kidding. :q)', 'dim'),
      date: () => print(new Date().toString().replace(/ \(.*\)$/, '')),
      echo: a => print(esc(a.join(' '))),
      history: () => print(hist.map((h, i) => `${pad(i + 1, 3)}  ${esc(h)}`).join('\n') || 'empty'),
      clear: () => { body.innerHTML = ''; },
      exit: () => api.hide(),
      hello: () => print('hey. type help.'), hi: () => print('hey. type help.'),
      rm: () => print('rm: permission denied. also, rude.', 'err')
    };
    const run = line => {
      const raw = line.trim(); if (!raw) return;
      hist.push(raw); hi = hist.length;
      print(`<span class="ok">❯</span> <span class="cmd">${esc(raw)}</span>`);
      const [cmd, ...args] = raw.split(/\s+/);
      const fn = C[cmd.toLowerCase()];
      fn ? fn(args) : print(`command not found: ${esc(cmd)} · try help`, 'err');
    };
    form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) input.value = hist[--hi]; }
      if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; }
      if (e.key === 'Tab') { e.preventDefault(); const m = Object.keys(C).find(k => k.startsWith(input.value)); if (m) input.value = m + ' '; }
    });
    el.querySelector('.term__x').addEventListener('click', () => api.hide());
    document.querySelectorAll('[data-open-term]').forEach(b => b.addEventListener('click', () => api.show()));

    /* ---- snake ---- */
    const startSnake = () => {
      const g = cvs.getContext('2d'), CELL = 15, GW = 32, GH = 20;
      let snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }], dir = { x: 1, y: 0 }, next = dir, food, score = 0, loop;
      const best = +(store.get('snake-best') || 0);
      const place = () => { do { food = { x: Math.floor(Math.random() * GW), y: Math.floor(Math.random() * GH) }; } while (snake.some(s => s.x === food.x && s.y === food.y)); };
      place();
      form.hidden = true; cvs.hidden = false; body.style.flex = '0 0 auto'; body.style.maxHeight = '64px';
      print('snake · eat the bugs <span class="dim">· arrows / wasd · esc to quit</span>', 'ok');
      const scoreLine = document.createElement('div'); scoreLine.className = 'dim'; body.appendChild(scoreLine);
      const paint = () => {
        g.fillStyle = '#070707'; g.fillRect(0, 0, 480, 300);
        g.fillStyle = '#121210'; for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) if ((x + y) % 2) g.fillRect(x * CELL, y * CELL, CELL, CELL);
        g.fillStyle = '#ff6b5b'; g.font = '13px JetBrains Mono, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✱', food.x * CELL + 7.5, food.y * CELL + 8);
        snake.forEach((s, i) => { g.fillStyle = i ? '#e9e9e4' : '#c8ff3e'; g.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2); });
        scoreLine.textContent = `bugs eaten ${score} · best ${Math.max(best, score)}`;
      };
      const keys = e => {
        const k = e.key.toLowerCase();
        const m = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k];
        if (k === 'escape' || k === 'q') { e.preventDefault(); e.stopPropagation(); game.stop(); return; }
        if (!m) return;
        e.preventDefault(); e.stopPropagation();
        if (m[0] !== -dir.x || m[1] !== -dir.y) next = { x: m[0], y: m[1] };
      };
      const tickG = () => {
        dir = next;
        const h = { x: (snake[0].x + dir.x + GW) % GW, y: (snake[0].y + dir.y + GH) % GH };
        if (snake.some(s => s.x === h.x && s.y === h.y)) return game.stop(false, true);
        snake.unshift(h);
        if (h.x === food.x && h.y === food.y) { score++; place(); if (score === 5) award('snake'); } else snake.pop();
        paint();
      };
      game = {
        stop(silent, died) {
          clearInterval(loop); removeEventListener('keydown', keys, true);
          cvs.hidden = true; form.hidden = false; body.style.flex = ''; body.style.maxHeight = '';
          if (score > best) store.set('snake-best', score);
          if (!silent) print(died ? `game over · ${score} bugs eaten${score > best ? ' · new best' : ''}` : `quit · ${score} bugs eaten`, died ? 'err' : 'dim');
          game = null; input.focus();
        }
      };
      addEventListener('keydown', keys, true);
      paint(); loop = setInterval(tickG, 95);
    };
    return api;
  })();

  /* ================= themes ================= */
  const THEMES = { default: '', warehouse: 'win Pipeline Panic', ink: 'win Ground Truth', blueprint: 'win Stack Match' };
  const THEME_EGG = { warehouse: 'pipeline', ink: 'ground', blueprint: 'match' };
  const themeOk = t => t === 'default' || found.has(THEME_EGG[t]);
  const setTheme = t => {
    if (!(t in THEMES) || !themeOk(t)) return false;
    if (t === 'default') delete root.dataset.theme; else root.dataset.theme = t;
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = getComputedStyle(root).getPropertyValue('--bg').trim() || '#050505';
    store.set('theme', t);
    particles.colour();
    document.querySelectorAll('[data-theme-pick]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themePick === t)));
    return true;
  };

  /* ================= arcade ================= */
  const arcade = (() => {
    const stage = document.querySelector('.arc__stage');
    const sBody = stage.querySelector('[data-stage-body]');
    const sTitle = stage.querySelector('[data-stage-title]');
    const sStat = stage.querySelector('[data-stage-stat]');
    const UNLOCK = { pipeline: 'warehouse', ground: 'ink', match: 'blueprint' };
    let cleanup = null, playing = false, lastBtn = null;
    const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const paint = () => {
      document.querySelectorAll('[data-card]').forEach(c => {
        const won = found.has(c.dataset.card);
        c.classList.toggle('is-won', won);
        c.querySelector('[data-lock]').innerHTML = `${won ? 'unlocked' : 'unlocks'} <b>${UNLOCK[c.dataset.card]}</b> theme`;
      });
      document.querySelectorAll('[data-theme-pick]').forEach(b => {
        const ok = themeOk(b.dataset.themePick);
        b.classList.toggle('is-locked', !ok); b.setAttribute('aria-disabled', String(!ok));
        b.title = ok ? `Use the ${b.dataset.themePick} theme` : `Locked: ${THEMES[b.dataset.themePick]}`;
      });
    };
    const close = () => {
      if (!playing) return;
      playing = false; cleanup && cleanup(); cleanup = null; stage.hidden = true; sBody.innerHTML = '';
      lastBtn && lastBtn.focus({ preventScroll: true });
    };
    const end = (id, won, msg) => {
      cleanup && cleanup(); cleanup = null;
      const t = UNLOCK[id];
      if (won) award(id);
      sBody.innerHTML = `<div class="g-end">
        <p class="g-sub">${esc(msg)}</p>
        <p class="glow">${won ? 'Unlocked' : 'Try again'}</p>
        ${won ? `<p class="g-sub">the ${t} theme is yours</p>` : ''}
        <div class="g-row" style="margin-top:24px">
          ${won ? `<button class="arc__play" type="button" data-use>Use ${t} theme <span aria-hidden="true">→</span></button>` : ''}
          <button class="arc__play" type="button" data-again>Play again <span aria-hidden="true">↺</span></button>
        </div></div>`;
      const use = sBody.querySelector('[data-use]');
      if (use) use.addEventListener('click', () => { setTheme(t); toast(`theme → ${t}`); close(); });
      sBody.querySelector('[data-again]').addEventListener('click', () => start(id));
      (use || sBody.querySelector('[data-again]')).focus();
    };

    /* --- 01 pipeline panic --- */
    const pipeline = () => {
      const STAGES = ['S3 raw zone', 'Glue + PySpark', 'Star schema', 'Parquet partitions', 'Athena SQL', 'Streamlit dashboard'];
      const LIMIT = 30; let left = LIMIT, k = 0, last = performance.now();
      sTitle.textContent = 'pipeline panic';
      sBody.innerHTML = `<p class="g-q">Raw CSV to dashboard. Click the stages in order.</p>
        <div class="pp__time"><i></i></div>
        <div class="pp__track">${STAGES.map((_, i) => `<div class="pp__slot">${pad(i + 1)}</div>`).join('')}</div>
        <div class="pp__chips">${shuffle(STAGES).map(t => `<button class="pp__chip" type="button">${t}</button>`).join('')}</div>
        <p class="g-sub">wrong stage costs 3 seconds</p>`;
      const slots = [...sBody.querySelectorAll('.pp__slot')], bar = sBody.querySelector('.pp__time i');
      sBody.querySelectorAll('.pp__chip').forEach(b => b.addEventListener('click', () => {
        if (b.textContent === STAGES[k]) {
          b.disabled = true; slots[k].textContent = STAGES[k]; slots[k].classList.add('is-full'); k++;
          if (k === STAGES.length) end('pipeline', true, `job succeeded · ${(LIMIT - left).toFixed(1)}s`);
        } else { left -= 3; b.classList.remove('is-bad'); void b.offsetWidth; b.classList.add('is-bad'); }
      }));
      const iv = setInterval(() => {
        const now = performance.now(); left -= (now - last) / 1000; last = now;
        bar.style.transform = `scaleX(${Math.max(0, left / LIMIT)})`; sStat.textContent = `${Math.max(0, left).toFixed(1)}s`;
        if (left <= 0) end('pipeline', false, 'job timed out');
      }, 100);
      cleanup = () => clearInterval(iv);
      sBody.querySelector('.pp__chip').focus();
    };

    /* --- 02 ground truth --- */
    const QS = [
      ['Where does the Cloud Warehouse keep its curated tables?', 'In S3, as Parquet partitioned by year and month', ['In Redshift, as raw CSV', 'In a local SQLite file', 'In a shared Google Sheet']],
      ['What does Architrex help you design?', 'System architecture, on an AI-assisted canvas', ['Ink-wash storybooks', 'Restock orders', 'Airflow DAGs']],
      ['Which two ranking models does Job Recommender compare?', 'TF-IDF and BM25', ['PageRank and HITS', 'k-NN and SVM', 'GPT-4 and Claude']],
      ['How does Storytelling with Art keep its ink-wash style?', 'Stable Diffusion 1.5 fine-tuned with LoRA', ['A photo filter after generation', 'Hand-painted templates', 'A GAN trained from scratch']],
      ['Where is Santhosh doing his MS in Data Science?', 'University of Arizona', ['Stanford University', 'Arizona State University', 'University of Texas']],
      ['What schedules the pipelines at Fundgazer?', 'Apache Airflow DAGs', ['A cron job on a laptop', 'Excel macros', 'Manual reruns every morning']],
      ['What does StockPilot compare its random forests against?', 'A seasonal weekly baseline', ['A coin flip', 'Last year’s sales only', 'Nothing, it trusts the model']]
    ];
    const ground = () => {
      const rounds = shuffle(QS).slice(0, 4); let r = 0;
      sTitle.textContent = 'ground truth';
      const ask = () => {
        sStat.textContent = `query ${r + 1}/${rounds.length}`;
        const [q, ok, bad] = rounds[r];
        const opts = shuffle([ok, ...bad]);
        sBody.innerHTML = `<p class="g-sub">retrieved 4 chunks · pick the grounded one</p><p class="g-q">${esc(q)}</p>
          <div class="g-opts">${opts.map((o, i) => `<button class="g-opt" type="button" data-ok="${o === ok}"><small>chunk #${pad(11 + i * 7, 3)} · score .${80 + Math.floor(Math.random() * 19)}</small>${esc(o)}</button>`).join('')}</div>`;
        sBody.querySelectorAll('.g-opt').forEach(b => b.addEventListener('click', () => {
          if (b.dataset.ok === 'true') {
            b.classList.add('is-ok'); sBody.querySelectorAll('.g-opt').forEach(x => x.disabled = true);
            setTimeout(() => { r++; r === rounds.length ? end('ground', true, '4/4 grounded · zero hallucinations') : ask(); }, 550);
          } else {
            b.classList.add('is-bad'); sBody.querySelectorAll('.g-opt').forEach(x => x.disabled = true);
            setTimeout(() => end('ground', false, `hallucination on query ${r + 1}. start over.`), 700);
          }
        }));
        sBody.querySelector('.g-opt').focus();
      };
      ask();
    };

    /* --- 03 stack match --- */
    const PAIRS = [['Architrex', 'WebSockets'], ['StockPilot', 'DuckDB'], ['Storytelling', 'LoRA'], ['Job Recommender', 'BM25'], ['Warehouse', 'Athena']];
    const match = () => {
      sTitle.textContent = 'stack match';
      const cards = shuffle(PAIRS.flatMap(([a, b], i) => [{ t: a, k: i, tech: false }, { t: b, k: i, tech: true }]));
      let open = [], moves = 0, done = 0, lock = false;
      sBody.innerHTML = `<p class="g-q">Match each project to the tech it runs on.</p>
        <div class="m-grid">${cards.map((c, i) => `<button class="m-card" type="button" data-i="${i}" aria-label="Card ${i + 1}, face down"><span class="m-back" aria-hidden="true">?</span><span class="m-face${c.tech ? ' is-tech' : ''}" aria-hidden="true">${esc(c.t)}</span></button>`).join('')}</div>
        <p class="g-sub">project ↔ tech</p>`;
      const els = [...sBody.querySelectorAll('.m-card')];
      sStat.textContent = 'moves 0';
      els.forEach(el => el.addEventListener('click', () => {
        const i = +el.dataset.i;
        if (lock || el.classList.contains('is-up')) return;
        el.classList.add('is-up'); el.setAttribute('aria-label', cards[i].t); open.push(i);
        if (open.length < 2) return;
        moves++; sStat.textContent = `moves ${moves}`;
        const [a, b] = open; open = [];
        if (cards[a].k === cards[b].k && cards[a].tech !== cards[b].tech) {
          els[a].classList.add('is-done'); els[b].classList.add('is-done'); done++;
          if (done === PAIRS.length) setTimeout(() => end('match', true, `all matched in ${moves} moves`), 600);
        } else {
          lock = true;
          setTimeout(() => { [a, b].forEach(j => { els[j].classList.remove('is-up'); els[j].setAttribute('aria-label', `Card ${j + 1}, face down`); }); lock = false; }, 800);
        }
      }));
      els[0].focus();
    };

    const GAMES = { pipeline, ground, match };
    const start = id => { cleanup && cleanup(); cleanup = null; playing = true; stage.hidden = false; sStat.textContent = ''; GAMES[id](); };
    document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => { lastBtn = b; start(b.dataset.play); }));
    stage.querySelector('[data-stage-x]').addEventListener('click', close);
    document.querySelectorAll('[data-theme-pick]').forEach(b => b.addEventListener('click', () => {
      const t = b.dataset.themePick;
      if (!setTheme(t)) { toast(`locked · ${THEMES[t]}`); return; }
      toast(`theme → ${t}`);
    }));
    paint();
    return { paint, close, start, get playing() { return playing; } };
  })();
  arcadeReady = true;
  (() => { const t = store.get('theme'); setTheme(t && t in THEMES && themeOk(t) ? t : 'default'); })();

  /* ================= global keys ================= */
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let kpos = 0;
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    // konami (works anywhere except while typing in the terminal)
    if (!term.open) {
      kpos = k === KONAMI[kpos] ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
      if (kpos === KONAMI.length) { kpos = 0; root.classList.toggle('dev'); award('konami'); toast(root.classList.contains('dev') ? 'dev mode on' : 'dev mode off'); return; }
    }
    if (e.key === '`' || e.key === '~') { e.preventDefault(); term.open ? term.hide() : term.show(); return; }
    if (term.open) { if (e.key === 'Escape') term.hide(); return; }
    if (arcade.playing) { if (e.key === 'Escape') arcade.close(); return; }
    if (e.key === 'Escape' && current && current.includes('/')) { go(parentOf(current)); return; }
    if (!booted) { if (e.key === 'Enter' && !enter.disabled) finishBoot(); return; }
    if (e.target.closest && e.target.closest('input,textarea')) return;
    if (kpos >= 5 && (k === 'arrowleft' || k === 'arrowright')) return; // mid-konami: don't flip pages
    if (['arrowright', 'pagedown'].includes(k)) step(1);
    else if (['arrowleft', 'pageup'].includes(k)) step(-1);
    else if (/^[1-6]$/.test(k)) go(order[+k - 1]);
  });

  /* ================= console game ================= */
  const S = 'font:12px JetBrains Mono,monospace;color:#c8ff3e';
  const D = 'font:12px JetBrains Mono,monospace;color:#888';
  console.log(`%c
   ███████╗ █████╗
   ██╔════╝██╔══██╗   santhosh adavala
   ███████╗███████║   backend + ai systems
   ╚════██║██╔══██║
   ███████║██║  ██║   you opened devtools. we're going to get along.
   ╚══════╝╚═╝  ╚═╝
`, S);
  console.log('%cmini game: a bug is hiding in my RAG pipeline. you get 3 probes.\n  play()      start bug hunt\n  probe(n)    check stage n (1-8)\n  hire()      the shortcut', D);
  if (window.top !== window) console.log('%c\u26a0 viewing on claude.ai? this site runs in a frame. in the console toolbar, switch the context dropdown from \u201ctop\u201d to the one ending in \u201cclaudeusercontent.com\u201d, then type play()', 'font:12px JetBrains Mono,monospace;color:#ffb020');
  const STAGES = ['upload', 'parse', 'chunk', 'embed', 'index', 'retrieve', 'rerank', 'answer'];
  let bug = -1, probes = 0;
  window.play = () => {
    bug = Math.floor(Math.random() * 8); probes = 3;
    console.log('%c' + STAGES.map((s, i) => `[${i + 1}] ${s}`).join('  →  '), S);
    console.log('%csomething breaks somewhere in here. probe(n) to inspect a stage. 3 probes. think binary search.', D);
  };
  window.probe = n => {
    if (bug < 0) return console.log('%crun play() first', D);
    n = Math.round(Number(n));
    if (!(n >= 1 && n <= 8)) return console.log('%cprobe a stage between 1 and 8', D);
    if (n - 1 === bug) {
      console.log(`%c✓ found it: stage ${n} (${STAGES[bug]}) was returning stale embeddings. fixed. nice debugging.`, S);
      award('console'); bug = -1; return;
    }
    probes--;
    console.log(`%c✗ stage ${n} is clean. the bug is ${n - 1 < bug ? 'downstream →' : '← upstream'}. ${probes} probe${probes === 1 ? '' : 's'} left.`, D);
    if (!probes) { console.log(`%cout of probes. it was stage ${bug + 1} (${STAGES[bug]}). play() to retry.`, D); bug = -1; }
  };
  window.hire = () => { console.log('%cgood call → santhu.dataworks@gmail.com', S); go('contact'); };
  window.unlock = k => {
    if (String(k).toLowerCase() === 'grounded') { console.log('%c✓ source egg unlocked. you read comments. rare.', S); award('source'); }
    else console.log('%cwrong key. the source knows.', D);
  };

  /* ================= cloud sync (claude.ai) ================= */
  (async () => {
    try {
      let w = 0;
      while (!(window.claude && window.claude.use) && w < 30) { await new Promise(r => setTimeout(r, 100)); w++; }
      if (!(window.claude && window.claude.use)) return;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      const doc = db.doc(`data/users/${id}/state`);
      const snap = await Promise.race([doc.get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
      const d = snap && snap.exists ? snap.data() : {};
      const before = [...found].sort().join(',');
      String(d.eggs || '').split(',').filter(k => EGGS[k]).forEach(k => found.add(k));
      mem.eggs = [...found].join(',');
      try { localStorage.setItem('eggs', mem.eggs); } catch (e) {}
      paintEggs(); arcade.paint();
      const best = Math.max(+(d.snake || 0), +(store.get('snake-best') || 0));
      mem['snake-best'] = String(best);
      cloud.doc = doc;
      if (d.theme && d.theme in THEMES && themeOk(d.theme)) setTheme(d.theme);
      cloud.ready = true;
      const remoteEggs = String(d.eggs || '').split(',').filter(k => EGGS[k]).sort().join(',');
      if (remoteEggs !== [...found].sort().join(',') || (store.get('theme') || 'default') !== (d.theme || 'default') || best !== +(d.snake || 0)) {
        if (found.size || store.get('theme') || best) cloud.save();
      }
      void before;
    } catch (e) { /* no cloud: keep browser storage only */ }
  })();

  /* ================= start ================= */
  { const h = decodeURIComponent(location.hash.slice(1)); activate(names.includes(alias(h)) ? alias(h) : 'home'); }
  if (booted) document.querySelector(`[data-view="${current}"]`).classList.add('shown');
}
