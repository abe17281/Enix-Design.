window.loadPortfolioContent().then(SITE => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canAnim = !!(window.gsap && window.ScrollTrigger) && !reduce;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- bind site details ---------- */
  document.title = SITE.name;
  $$('[data-bind]').forEach(el => { el.textContent = SITE[el.dataset.bind]; });
  const brandLogo = $('#brandLogo');
  if (brandLogo && SITE.brandLogo) brandLogo.src = SITE.brandLogo;
  const footBrandLogo = $('#footBrandLogo');
  if (footBrandLogo && SITE.brandLogo) footBrandLogo.src = SITE.brandLogo;
  const setImage = (id, src, alt) => { const el = $('#' + id); if (!el) return; if (src) el.src = src; else el.closest('.media')?.classList.add('media-empty'); if (alt) el.alt = alt; };
  setImage('heroWorkOne', SITE.heroImages?.[0] || SITE.projects?.[0]?.images?.[0], 'Featured project');
  setImage('heroWorkTwo', SITE.heroImages?.[1] || SITE.projects?.[1]?.images?.[0], 'Featured design');
  setImage('heroPortrait', SITE.heroImages?.[2] || SITE.portrait || 'enioluwa-portrait.png', 'Portrait featured on the homepage');
  setImage('aboutPortrait', SITE.aboutPortrait || 'enioluwa-portrait.png', 'Portrait of ' + SITE.name);
  const portraitCaption = $('#aboutPortraitCaption');
  if (portraitCaption) { portraitCaption.textContent = SITE.aboutPortraitCaption || ''; portraitCaption.hidden = !SITE.aboutPortraitCaption; }
  const aboutSkills = Array.isArray(SITE.aboutSkills) ? SITE.aboutSkills : ['Photoshop','Illustrator','InDesign','Procreate'];
  const aboutSkillsList = $('#aboutSkillsList');
  if (aboutSkillsList) aboutSkillsList.innerHTML = aboutSkills.filter(skill => String(skill).trim()).map(skill => { const item = document.createElement('li'); item.textContent = skill; return item.outerHTML; }).join('');
  const aboutDescription = $('#aboutDescription');
  if (aboutDescription && SITE.aboutDescription) aboutDescription.textContent = SITE.aboutDescription;
  $('#footMail').href = 'mailto:' + SITE.email;
  $('#footTel').href = 'tel:' + SITE.phone.replace(/[^\d+]/g, '');
  $('#year').textContent = new Date().getFullYear();
  $('#footSocial').innerHTML = SITE.socials.map(s => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a></li>').join('');

  /* responsive project-type picker */
  (() => {
    const select = $('#topic'), picker = $('.topic-picker'), trigger = $('#topicTrigger');
    const value = $('#topicValue'), list = $('#topicOptions'), label = $('#topicLabel');
    let active = select.selectedIndex;
    const options = [...select.options].map((option, index) => {
      const item = document.createElement('div');
      item.className = 'topic-option';
      item.id = 'topicOption' + index;
      item.setAttribute('role', 'option');
      item.textContent = option.textContent;
      item.addEventListener('click', () => choose(index));
      list.append(item);
      return item;
    });
    const sync = () => {
      value.textContent = select.selectedOptions[0]?.textContent || '';
      options.forEach((option, index) => option.setAttribute('aria-selected', String(index === select.selectedIndex)));
    };
    const setActive = index => {
      active = (index + options.length) % options.length;
      options.forEach((option, i) => option.classList.toggle('is-active', i === active));
      trigger.setAttribute('aria-activedescendant', options[active].id);
      options[active].scrollIntoView({ block: 'nearest' });
    };
    const close = () => {
      list.hidden = true;
      picker.classList.remove('is-open', 'opens-up');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-activedescendant');
    };
    const updateDirection = () => {
      const rect = trigger.getBoundingClientRect();
      const maxHeight = parseFloat(getComputedStyle(list).maxHeight) || innerHeight * .4;
      const menuHeight = Math.min(list.scrollHeight, maxHeight);
      const below = innerHeight - rect.bottom - 8;
      const above = rect.top - 8;
      picker.classList.toggle('opens-up', below < menuHeight && above > below);
    };
    const open = () => {
      list.hidden = false;
      picker.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      setActive(select.selectedIndex);
      updateDirection();
    };
    const choose = index => {
      select.selectedIndex = index;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      close();
      trigger.focus();
    };
    trigger.addEventListener('click', () => list.hidden ? open() : close());
    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (list.hidden) open();
        else setActive(active + (event.key === 'ArrowDown' ? 1 : -1));
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        if (list.hidden) open();
        setActive(event.key === 'Home' ? 0 : options.length - 1);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (list.hidden) open();
        else choose(active);
      } else if (event.key === 'Escape' && !list.hidden) {
        event.preventDefault();
        close();
      } else if (event.key === 'Tab') {
        close();
      }
    });
    select.addEventListener('change', sync);
    document.addEventListener('pointerdown', event => {
      if (!picker.contains(event.target)) close();
    });
    addEventListener('resize', () => {
      if (!list.hidden) updateDirection();
    });
    label.htmlFor = trigger.id;
    select.hidden = true;
    picker.classList.add('is-customized');
    trigger.hidden = false;
    sync();
  })();

  /* ---------- render placeholders / media ---------- */
  function mediaEl(item, ratio, tone, label) {
    const f = document.createElement('div');
    f.className = 'media ' + ratio;
    f.innerHTML = item.img
      ? '<img src="' + esc(item.img) + '" alt="' + esc(item.title || item.cap || '') + '" loading="lazy" decoding="async">'
      : '<div class="ph t' + tone + '"><span>' + label + '</span></div>';
    return f;
  }

  /* stats */
  $('#stats').innerHTML = SITE.stats.map(s => '<div class="stat"><b data-n="' + s.n + '" data-suffix="' + esc(s.suffix || '') + '">' + s.n + esc(s.suffix || '') + '</b><span>' + esc(s.label) + '</span></div>').join('');

  /* logos */
  $('#logoTrack').innerHTML = SITE.logos.filter(l => l.img).map(l => '<div class="logo-slot"><img src="' + esc(l.img) + '" alt="' + esc(l.name || 'Client logo') + '" decoding="async" loading="lazy"></div>').join('');

  const galleryItems = (SITE.gallery || []).filter(g => g.img);
  const galleryPreview = $('#galleryPreview');
  galleryItems.slice(0, 4).forEach((g, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-preview-item';
    button.dataset.galleryIndex = i;
    button.setAttribute('aria-label', 'View ' + (g.cap || 'gallery image'));
    const image = document.createElement('img');
    image.src = g.img;
    image.alt = g.cap || 'Gallery preview';
    image.decoding = 'async';
    image.loading = 'lazy';
    button.appendChild(image);
    galleryPreview.appendChild(button);
  });

  /* projects: every project can hold many pictures */
  const projectSlides = (p, pi) => {
    const imgs = (p.images && p.images.length) ? p.images : (p.img ? [p.img] : []);
    const desc = p.category + ', ' + p.year + '. ' + p.desc;
    if (imgs.length) return imgs.map(src => ({ src, title: p.title, desc, tone: 1, ratio: 'r-45', label: '' }));
    return Array.from({ length: p.placeholders || 4 }, (_, k) => ({ title: p.title, desc, tone: ((pi + k) % 6) + 1, ratio: k % 2 ? 'r-169' : 'r-45', label: 'Project picture ' + (k + 1) }));
  };
  const track = $('#workTrack');
  SITE.projects.forEach((p, i) => {
    const slides = projectSlides(p, i), first = slides[0];
    const b = document.createElement('button');
    b.className = 'card'; b.dataset.cursor = 'View'; b.dataset.index = i;
    b.setAttribute('aria-label', 'Open ' + p.title + (slides.length > 1 ? ', ' + slides.length + ' pictures' : ''));
    const cover = mediaEl(first.src ? { img: first.src, title: p.title } : {}, 'r-45', (i % 6) + 1, 'Cover picture');
    b.appendChild(cover);
    const meta = document.createElement('div'); meta.className = 'card-meta';
    meta.innerHTML = '<div><h3>' + esc(p.title) + '</h3><p class="card-cat">' + esc(p.category) + '</p></div><span>' + esc(p.year) + '</span>';
    b.appendChild(meta); track.appendChild(b);
  });

  /* ---------- menu, nav state, progress ---------- */
  const menuBtn = $('#menuBtn');
  const menuIcon = $('img', menuBtn);
  const setMenu = o => {
    document.body.classList.toggle('menu-open', o);
    menuBtn.setAttribute('aria-expanded', o);
    menuBtn.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
    menuIcon.src = o ? './static/static/projects/x-lg.svg' : './static/static/image.webp';
  };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#overlay a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const nav = $('#nav'), prog = $('#progress');
  const onScroll = () => {
    nav.classList.toggle('solid', scrollY > 40);
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const linkMap = {}; $$('.links a').forEach(a => linkMap[a.dataset.link] = a);
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { Object.values(linkMap).forEach(l => l.classList.remove('on')); const l = linkMap[en.target.dataset.nav]; if (l) l.classList.add('on'); }
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('[data-nav]').forEach(s => io.observe(s));

  /* ---------- accordion ---------- */
  const faq = $('#faqList');
  $$('.q', faq).forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    $$('.q', faq).forEach(b => { b.setAttribute('aria-expanded', 'false'); b.closest('.acc').classList.remove('open'); });
    btn.setAttribute('aria-expanded', !open); btn.closest('.acc').classList.toggle('open', !open);
    if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 760);
  }));

  /* Render testimonials from Supabase when available; retain HTML fallback otherwise. */
  if (Array.isArray(SITE.testimonials) && SITE.testimonials.length) {
    $('#slides').innerHTML = SITE.testimonials.map(t =>
      '<figure class="slide"><blockquote class="quote">“' + esc(t.quote || '') +
      '”</blockquote><figcaption class="who"><b>' + esc(t.client_name || '') +
      '</b></figcaption></figure>').join('');
  }

  /* ---------- testimonials ---------- */
  (() => {
    const slides = $('#slides'), vp = $('#viewport'), n = slides.children.length; let i = 0;
    $('#tot').textContent = n;
    const go = k => { i = (k + n) % n; slides.style.transform = 'translateX(' + (-100 * i) + '%)'; $('#cur').textContent = i + 1; };
    $('#next').addEventListener('click', () => go(i + 1)); $('#prev').addEventListener('click', () => go(i - 1));
    let sx = null;
    vp.addEventListener('pointerdown', e => { sx = e.clientX; vp.classList.add('drag'); });
    addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; vp.classList.remove('drag'); if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); });
    addEventListener('pointercancel', () => { sx = null; vp.classList.remove('drag'); });
  })();

  /* ---------- contact form: save messages to Supabase ---------- */
  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    const d = new FormData(e.target), note = $('#note'), submit = $('button[type="submit"]', e.target);
    const name = String(d.get('name') || '').trim();
    const email = String(d.get('email') || '').trim();
    const message = String(d.get('message') || '').trim();
    if (!name || !/\S+@\S+\.\S+/.test(email) || !message) {
      note.textContent = 'Add your name, a valid email and a message, then send again.'; return;
    }
    const db = window.getSupabaseClient?.();
    if (!db) {
      note.textContent = 'The contact form is not connected yet. Please email ' + SITE.email + '.';
      return;
    }
    submit.disabled = true; note.textContent = 'Sending your message…';
    try {
      const topic = String(d.get('topic') || 'General enquiry');
      const { error } = await db.from('messages').insert({
        sender_name:name, sender_email:email, topic,
        message, status:'unread'
      });
      if (error) throw error;

      // Send notifications through a Supabase Edge Function using EmailJS.
      // The function discovers current administrator emails from trusted Supabase app_metadata.
      const { error: emailError } = await db.functions.invoke('send-contact-email', {
        body: { name, email, topic, message }
      });
      if (emailError) {
        console.error('Contact email notification failed:', emailError);
        note.textContent = 'Your message was saved, but the email notification could not be sent. Please try again or email ' + SITE.email + '.';
        return;
      }
      e.target.reset();
      note.textContent = 'Thank you! Your message has been sent and the designer has been notified by email.';
    } catch (error) {
      console.error('Contact form submission failed:', error);
      note.textContent = 'Sorry, your message could not be sent. Please email ' + SITE.email + '.';
    } finally { submit.disabled = false; }
  });

  /* ---------- viewer: flips through every picture of a project ---------- */
  (() => {
    const lb = $('#lb'), stage = $('#lbStage'), thumbs = $('#lbThumbs');
    let slides = [], cur = 0, opener = null, wrapSlides = true;
    const slideEl = s => {
      if (s.src) { const im = document.createElement('img'); im.className = 'lb-img lb-slide'; im.src = s.src; im.alt = s.title; return im; }
      const m = mediaEl({}, s.ratio, s.tone, s.label); m.classList.add('lb-slide'); return m;
    };
    const show = i => {
      cur = wrapSlides ? (i + slides.length) % slides.length : Math.max(0, Math.min(slides.length - 1, i)); const s = slides[cur];
      stage.innerHTML = ''; stage.appendChild(slideEl(s));
      $('#lbTitle').textContent = s.title; $('#lbDesc').textContent = s.desc;
      $('#lbCount').textContent = slides.length > 1 ? (cur + 1) + ' / ' + slides.length : '';
      $('#lbPrev').disabled = !wrapSlides && cur === 0;
      $('#lbNext').disabled = !wrapSlides && cur === slides.length - 1;
      $$('button', thumbs).forEach((b, j) => { b.classList.toggle('on', j === cur); b.setAttribute('aria-current', j === cur); });
    };
    const open = (list, i, withThumbs, wrap = true) => {
      slides = list; wrapSlides = wrap; opener = document.activeElement; thumbs.innerHTML = '';
      if (withThumbs && slides.length > 1) slides.forEach((s, j) => {
        const b = document.createElement('button'); b.setAttribute('aria-label', 'Show picture ' + (j + 1));
        b.innerHTML = s.src ? '<img src="' + esc(s.src) + '" alt="">' : '<div class="t' + s.tone + '"></div>';
        b.addEventListener('click', () => show(j)); thumbs.appendChild(b);
      });
      lb.classList.toggle('single', slides.length < 2);
      show(i); lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); $('#lbX').focus();
    };
    const close = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); stage.innerHTML = ''; if (opener) opener.focus(); };
    $$('.card').forEach(el => el.addEventListener('click', () => open(projectSlides(SITE.projects[+el.dataset.index], +el.dataset.index), 0, true)));
    const gallerySlides = galleryItems.map((g, i) => ({ src: g.img, title: g.cap, desc: '', tone: ((i + 2) % 6) + 1, ratio: g.ratio, label: g.cap }));
    const galleryPreviewSlides = gallerySlides.slice(0, 4);
    $$('.g-item').forEach((el, i) => el.addEventListener('click', () => open(gallerySlides, i, false)));
    $$('.gallery-preview-item').forEach(el => el.addEventListener('click', () => open(galleryPreviewSlides, +el.dataset.galleryIndex, false, false)));
    $('#lbX').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => show(cur - 1)); $('#lbNext').addEventListener('click', () => show(cur + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    let sx = null;
    stage.addEventListener('pointerdown', e => { sx = e.clientX; });
    addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (lb.classList.contains('open') && Math.abs(dx) > 50 && slides.length > 1) show(cur + (dx < 0 ? 1 : -1)); });
    addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  })();


  /* ---------- hero gradient field (reacts to the pointer) ---------- */
  (() => {
    const cv = $('#bg'), hero = $('#home'), ctx = cv.getContext('2d'); let w, h, t = 0, mx = .7, my = .4, tx = .7, ty = .4, vis = true;
    const dpr = .55, cols = ['255,61,127', '139,92,255', '25,211,255', '255,178,61'];
    const size = () => { const r = cv.getBoundingClientRect(); w = cv.width = Math.max(1, r.width * dpr | 0); h = cv.height = Math.max(1, r.height * dpr | 0); if (reduce) draw(); };
    function draw() {
      mx += (tx - mx) * .05; my += (ty - my) * .05;
      ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
      cols.forEach((c, i) => {
        const x = i === 0 ? mx * w : (.5 + .42 * Math.sin(t * (.14 + i * .05) + i * 1.9)) * w;
        const y = i === 0 ? my * h : (.5 + .36 * Math.cos(t * (.17 + i * .04) + i * 1.3)) * h;
        const R = (.3 + i * .05) * Math.max(w, h);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, 'rgba(' + c + ',.34)'); g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      });
    }
    size(); addEventListener('resize', size);
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; });
    if (reduce) return;
    new IntersectionObserver(es => vis = es[0].isIntersecting).observe(hero);
    (function loop() { if (vis && !document.hidden) { t += .016; draw(); } requestAnimationFrame(loop); })();
  })();

  /* ---------- marquee rows (speed follows scrolling) ---------- */
  if (!reduce) {
    const rows = $$('.m-row').map(row => {
      const tr = $('.track-m', row), singleLogoTrack = tr.id === 'logoTrack';
      if (!singleLogoTrack) { const one = tr.innerHTML; tr.innerHTML = one + one + one + one; }
      return { row, tr, dir: +row.dataset.dir, skew: !!row.dataset.skew, singleLogoTrack, logoSteps: [], x: 0, w: 0 };
    });
    const measure = () => rows.forEach(r => {
      r.w = r.tr.scrollWidth / (r.singleLogoTrack ? 1 : 4);
      if (r.singleLogoTrack) {
        r.logoSteps = [...r.tr.children].map(item => item.getBoundingClientRect().width + parseFloat(getComputedStyle(item).marginRight));
      }
      if (r.dir > 0 && r.x === 0) r.x = -r.w / 2;
    });
    measure(); addEventListener('resize', measure); if (document.fonts) document.fonts.ready.then(measure);
    let last = performance.now(), lastY = scrollY, boost = 0;
    (function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const dy = scrollY - lastY; lastY = scrollY;
      boost += (Math.max(-70, Math.min(70, dy)) - boost) * .08;
      rows.forEach(r => {
        r.x += r.dir * (140 * dt + boost * .9);
        if (r.singleLogoTrack) {
          while (r.logoSteps.length && r.x <= -r.logoSteps[0]) {
            const step = r.logoSteps.shift();
            r.logoSteps.push(step);
            r.tr.append(r.tr.firstElementChild);
            r.x += step;
          }
        } else if (r.w) { if (r.x <= -r.w) r.x += r.w; if (r.x > 0) r.x -= r.w; }
        r.tr.style.transform = 'translate3d(' + r.x + 'px,0,0)' + (r.skew ? ' skewX(' + (-boost * .12).toFixed(2) + 'deg)' : '');
      });
      requestAnimationFrame(loop);
    })(last);
  }

  /* spotlight on service cards */
  $$('.sv').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px');
  }));

  if (!canAnim) return;

  /* =====================================================================
     GSAP motion
     ===================================================================== */
  document.documentElement.classList.add('anim');
  gsap.registerPlugin(ScrollTrigger);

  function splitWords(el) {
    const text = el.textContent.trim(); el.setAttribute('aria-label', text); el.textContent = '';
    const words = text.split(/\s+/);
    words.forEach((w, i) => {
      const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); s.textContent = w; el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return $$('.w', el);
  }

  /* page-load sequence */
  gsap.set('.hero-title .ln > span', { yPercent: 115 });
  gsap.set('.hero-in', { opacity: 0, y: 26 });
  gsap.set('.nav', { opacity: 0 });
  gsap.set('.sc', { opacity: 0, scale: .82, y: 60 });
  gsap.set('.ring', { opacity: 0, scale: .5 });
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .to('.hero-title .ln > span', { yPercent: 0, duration: 1.4, stagger: .12 }, .1)
    .to('.nav', { opacity: 1, duration: 1.1 }, .5)
    .to('.hero-in', { opacity: 1, y: 0, duration: 1, stagger: .12 }, .7)
    .to('.sc', { opacity: 1, scale: 1, y: 0, duration: 1.5, stagger: .14, ease: 'expo.out' }, .35)
    .to('.ring', { opacity: 1, scale: 1, duration: 1.2, ease: 'back.out(1.6)' }, 1.2)
    .add(() => {
      $$('.sc').forEach((el, i) => gsap.to(el, { y: i % 2 ? 12 : -12, duration: 3 + i * .6, ease: 'sine.inOut', repeat: -1, yoyo: true }));
    }, '>');

  /* hero cards follow the pointer at different depths */
  if (fine) {
    const stackEl = $('#home'); const qs = $$('.sc').map(el => ({ x: gsap.quickTo(el, 'x', { duration: .9, ease: 'power3' }), d: +el.dataset.depth }));
    stackEl.addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      qs.forEach(q => q.x(nx * q.d * -1.4));
    });
  }

  /* section titles */
  $$('.sec-title').forEach(t => {
    const inner = document.createElement('span'); inner.className = 't-in'; inner.innerHTML = t.innerHTML;
    t.innerHTML = ''; t.appendChild(inner); t.classList.add('mask');
    gsap.from(inner, { yPercent: 108, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: t, start: 'top 90%', once: true } });
  });

  /* statement fills in as you read */
  $$('.scrub').forEach(el => {
    const w = splitWords(el);
    gsap.to(w, { opacity: 1, stagger: .12, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true } });
  });

  /* counters */
  $$('.stat b').forEach(el => {
    const n = +el.dataset.n, suf = el.dataset.suffix, o = { v: 0 };
    el.textContent = '0' + suf;
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(o, { v: n, duration: 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } }) });
  });

  /* portrait reveal */
  gsap.from('.about-media .media', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut', scrollTrigger: { trigger: '.about-media', start: 'top 82%', once: true } });

  /* projects scroll sideways while the section is pinned */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 801px)', () => {
    const tr = $('#workTrack');
    const dist = () => Math.max(0, tr.scrollWidth - innerWidth);
    gsap.to(tr, { x: () => -dist(), ease: 'none', scrollTrigger: {
      trigger: '#workPin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .8, invalidateOnRefresh: true,
      onUpdate: s => gsap.set('.wprog i', { scaleX: s.progress })
    } });
    $$('.card').forEach(c => gsap.from(c, { opacity: 0, y: 60, duration: 1, ease: 'power3.out', delay: .1 * ($$('.card').indexOf(c)), scrollTrigger: { trigger: '#workPin', start: 'top 70%', once: true } }));
  });

  /* services, gallery, lists */
  gsap.from('.sv', { y: 70, opacity: 0, duration: 1.1, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '#svGrid', start: 'top 85%', once: true } });
  gsap.from('.g-item', { y: 60, opacity: 0, duration: 1, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '#gal', start: 'top 85%', once: true } });
  $$('.g-item').forEach((el, i) => { if (i % 2) gsap.fromTo(el.firstElementChild, { y: 30 }, { y: -30, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }); });
  [['#faqList', '.acc']].forEach(([root, sel]) => {
    const el = $(root); if (!el) return;
    const rows = $$(sel, el).filter(r => r.parentElement === el);
    gsap.from(rows, { y: 44, opacity: 0, duration: 1, stagger: .09, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  /* tilt on gallery pictures */
  if (fine) $$('.g-item').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      gsap.to(el, { rotationY: px * 9, rotationX: -py * 9, transformPerspective: 900, duration: .5, ease: 'power3.out', overwrite: 'auto' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotationX: 0, rotationY: 0, duration: .8, ease: 'power3.out', overwrite: 'auto' }));
  });

  /* footer wordmark */
  gsap.fromTo('#footWord', { yPercent: 35 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* magnetic buttons */
  if (fine) $$('[data-magnet]').forEach(b => {
    const xt = gsap.quickTo(b, 'x', { duration: .6, ease: 'power3' }), yt = gsap.quickTo(b, 'y', { duration: .6, ease: 'power3' });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); xt((e.clientX - (r.left + r.width / 2)) * .3); yt((e.clientY - (r.top + r.height / 2)) * .3); });
    b.addEventListener('pointerleave', () => { xt(0); yt(0); });
  });

  addEventListener('load', () => ScrollTrigger.refresh());

  // Keep the branded intro visible until the landing page has been populated.
  const intro = document.getElementById('enix-intro');
  if (intro) {
    const elapsed = performance.now() - (window.__enixIntroStartedAt || performance.now());
    const minimumIntroTime = 2750;
    const finishIntro = () => {
      const remaining = Math.max(0, minimumIntroTime - elapsed);
      setTimeout(() => {
        intro.classList.add('is-leaving');
        setTimeout(() => intro.remove(), 850);
      }, remaining);
    };
    finishIntro();
  }
}).catch(error => {
  console.error('Could not load content.json:', error);
  // Do not leave visitors behind a permanent intro if content loading fails.
  const intro = document.getElementById('enix-intro');
  if (intro) setTimeout(() => intro.classList.add('is-leaving'), 3000);
});
