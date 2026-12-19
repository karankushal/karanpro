/* ==========================================================================
   Karan Kushal Vambravilli — Interactive Portfolio Engine
   Scroll transitions, live signal canvas, hardware simulators & UI polish
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Toast Utility ---------- */
  const toastEl = $('#toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  /* ---------- Theme Toggle ---------- */
  const themeToggle = $('#themeToggle');
  const savedTheme = localStorage.getItem('kk-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
  themeToggle?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('kk-theme', next);
    showToast(`Switched to ${next} mode`);
  });

  /* ---------- Mobile Nav ---------- */
  const navToggle = $('#navToggle');
  const mainNav = $('#mainNav');
  navToggle?.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  });
  $$('.nav-link', mainNav).forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- Footer Year ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Scroll Progress, Header, Back-to-Top, Timelines & Parallax ---------- */
  const siteHeader = $('#siteHeader');
  const scrollProgress = $('#scrollProgress');
  const backToTop = $('#backToTop');
  const ringProgress = $('#ringProgress');
  const ringCircumference = 2 * Math.PI * 19; // ~119.38
  const parallaxEls = $$('[data-parallax]');
  const timelines = $$('[data-timeline]');

  let ticking = false;
  function updateOnScroll() {
    const scrollY = window.scrollY || window.pageYOffset;
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollY / docHeight));

    siteHeader?.classList.toggle('scrolled', scrollY > 18);
    if (scrollProgress) scrollProgress.style.transform = `scaleX(${ratio})`;

    if (backToTop) backToTop.classList.toggle('visible', scrollY > 380);
    if (ringProgress) {
      ringProgress.style.strokeDashoffset = String(ringCircumference * (1 - ratio));
    }

    // Scroll-linked timeline trace line fill
    const viewMid = window.innerHeight * 0.72;
    timelines.forEach((tl) => {
      const rect = tl.getBoundingClientRect();
      const fill = $('.timeline-fill', tl);
      if (!fill) return;
      const pct = Math.min(1, Math.max(0, (viewMid - rect.top) / Math.max(1, rect.height)));
      fill.style.height = `${pct * 100}%`;
    });

    // Subtle scroll parallax
    if (!prefersReducedMotion && window.innerWidth > 768) {
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax || '0.06');
        const offset = scrollY * speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    }
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateOnScroll);
      ticking = true;
    }
  }, { passive: true });
  updateOnScroll();

  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  /* ---------- Active Section Highlight (Nav & Side Rail) ---------- */
  const sectionAnchors = $$('[data-section-anchor]');
  const navLinks = $$('.nav-link');
  const railItems = $$('.rail-item');

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.getAttribute('data-section-anchor');
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
      railItems.forEach((a) => a.classList.toggle('active', a.dataset.section === id));
    });
  }, { rootMargin: '-40% 0px -48% 0px', threshold: 0.01 });
  sectionAnchors.forEach((sec) => sectionObserver.observe(sec));

  /* ---------- Scroll-Reveal Animations & Counters & Meters ---------- */
  function animateCounter(el) {
    const target = parseInt(el.dataset.count, 10);
    if (Number.isNaN(target)) return;
    if (prefersReducedMotion) {
      el.textContent = String(target);
      return;
    }
    const start = performance.now();
    const duration = 950;
    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const target = entry.target;
      target.classList.add('revealed');

      // Trigger nested counters & score bars once revealed
      $$('[data-count]', target).forEach(animateCounter);
      $$('.meter-fill', target).forEach((bar) => {
        bar.style.width = `${bar.dataset.width || 0}%`;
      });

      obs.unobserve(target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -60px 0px' });

  $$('[data-reveal]').forEach((el) => revealObserver.observe(el));

  /* ---------- Spotlight Cursor Tracking & Subtle Tilt ---------- */
  const spotlightCards = $$('.spotlight-card');
  spotlightCards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);

      if (!prefersReducedMotion && card.classList.contains('tilt-card') && window.innerWidth > 960) {
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(700px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg) translateY(-3px)`;
      }
    });
    card.addEventListener('pointerleave', () => {
      if (card.classList.contains('tilt-card')) card.style.transform = '';
    });
  });

  /* ---------- Hero Oscilloscope / Signal Canvas ---------- */
  const signalCanvas = $('#signalCanvas');
  if (signalCanvas) {
    const ctx = signalCanvas.getContext('2d');
    let width = 0, height = 0, pointerY = 0.5, phase = 0;

    function resizeSignal() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = signalCanvas.clientWidth;
      height = signalCanvas.clientHeight;
      signalCanvas.width = width * dpr;
      signalCanvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeSignal();
    window.addEventListener('resize', resizeSignal);

    signalCanvas.parentElement?.addEventListener('pointermove', (e) => {
      const rect = signalCanvas.getBoundingClientRect();
      pointerY = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    });

    function drawSignal() {
      ctx.clearRect(0, 0, width, height);
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const baseY = height * (0.58 + (pointerY - 0.5) * 0.14);

      // Wave 1: smooth analog carrier (cyan)
      ctx.beginPath();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = isLight ? 'rgba(8, 145, 178, 0.35)' : 'rgba(34, 211, 238, 0.35)';
      for (let x = 0; x <= width; x += 6) {
        const y = baseY + Math.sin(x * 0.009 + phase) * 34 + Math.sin(x * 0.022 - phase * 0.6) * 12;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Wave 2: harmonic trace (amber)
      ctx.beginPath();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.25)' : 'rgba(245, 158, 11, 0.28)';
      for (let x = 0; x <= width; x += 6) {
        const y = baseY + Math.cos(x * 0.007 - phase * 0.8) * 52 * Math.sin(x * 0.0018 + 0.4);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Wave 3: digital clock pulse line near bottom
      ctx.beginPath();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = isLight ? 'rgba(5, 150, 105, 0.24)' : 'rgba(52, 211, 153, 0.22)';
      const stepW = 68;
      const offset = (phase * 36) % (stepW * 2);
      const clockY = height * 0.84;
      for (let x = -stepW * 2; x <= width + stepW; x += stepW) {
        const high = (Math.floor(x / stepW) % 2) === 0;
        const y = high ? clockY - 12 : clockY + 12;
        const px = x + offset;
        ctx.lineTo(px, y);
        ctx.lineTo(px + stepW, y);
      }
      ctx.stroke();

      // Subtle glowing sample nodes on wave 1
      ctx.fillStyle = isLight ? 'rgba(8, 145, 178, 0.55)' : 'rgba(34, 211, 238, 0.72)';
      for (let x = 80; x < width; x += 180) {
        const y = baseY + Math.sin(x * 0.009 + phase) * 34 + Math.sin(x * 0.022 - phase * 0.6) * 12;
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        phase += 0.018;
        requestAnimationFrame(drawSignal);
      }
    }
    drawSignal();
  }

  /* ---------- Skills Category Filter ---------- */
  const filterBtns = $$('.filter-btn');
  const skillCards = $$('.skill-card');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filter;
      filterBtns.forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      skillCards.forEach((card) => {
        const match = cat === 'all' || card.dataset.category === cat;
        card.classList.toggle('hidden-skill', !match);
        if (match) {
          card.style.opacity = '1';
          card.style.transform = 'none';
        }
      });
    });
  });

  /* ---------- Demo 1: 10-Segment Intelligent Headlight Simulator ---------- */
  const beamArray = $('#beamArray');
  const ledStrip = $('#ledStrip');
  const oncomingCar = $('#oncomingCar');
  const carSlider = $('#carPosition');
  const carPosVal = $('#carPosVal');
  const headlightReadout = $('#headlightReadout');
  const autoSweepBtn = $('#autoSweepBtn');

  if (beamArray && ledStrip && carSlider) {
    const TOTAL_SEGS = 10;
    const beamCones = [];
    const ledSegs = [];

    for (let i = 0; i < TOTAL_SEGS; i++) {
      const cone = document.createElement('div');
      cone.className = 'beam-cone';
      beamArray.appendChild(cone);
      beamCones.push(cone);

      const seg = document.createElement('div');
      seg.className = 'led-seg';
      seg.textContent = String(i + 1);
      ledStrip.appendChild(seg);
      ledSegs.push(seg);
    }

    let autoSweep = !prefersReducedMotion;
    let sweepDir = 1;
    let carPos = 50;

    function renderHeadlights(posPercent) {
      carPos = posPercent;
      if (oncomingCar) oncomingCar.style.left = `${posPercent}%`;
      if (carPosVal) carPosVal.textContent = `${Math.round(posPercent)}%`;

      const centerIdx = (posPercent / 100) * TOTAL_SEGS;
      let activeCount = 0;
      for (let i = 0; i < TOTAL_SEGS; i++) {
        const segCenter = i + 0.5;
        const dimmed = Math.abs(segCenter - centerIdx) < 1.15;
        beamCones[i].classList.toggle('dimmed', dimmed);
        ledSegs[i].classList.toggle('off', dimmed);
        if (!dimmed) activeCount++;
      }
      if (headlightReadout) {
        headlightReadout.textContent = `ACTIVE: ${activeCount}/10 SEG`;
      }
    }

    carSlider.addEventListener('input', () => {
      autoSweep = false;
      autoSweepBtn?.classList.remove('active');
      renderHeadlights(parseFloat(carSlider.value));
    });

    autoSweepBtn?.addEventListener('click', () => {
      autoSweep = !autoSweep;
      autoSweepBtn.classList.toggle('active', autoSweep);
    });

    renderHeadlights(carPos);
    function sweepLoop() {
      if (autoSweep) {
        carPos += sweepDir * 0.35;
        if (carPos >= 92) sweepDir = -1;
        if (carPos <= 8) sweepDir = 1;
        carSlider.value = String(carPos);
        renderHeadlights(carPos);
      }
      requestAnimationFrame(sweepLoop);
    }
    if (!prefersReducedMotion) requestAnimationFrame(sweepLoop);
  }

  /* ---------- Demo 2: L298N DC Motor Control Bench ---------- */
  const motorRotor = $('#motorRotor');
  const motorPwm = $('#motorPwm');
  const pwmVal = $('#pwmVal');
  const motorReadout = $('#motorReadout');
  const pinIn1 = $('#pinIn1');
  const pinIn2 = $('#pinIn2');
  const pinEna = $('#pinEna');
  const pinState = $('#pinState');
  const dirButtons = $$('.dir-buttons:not(.wave-tabs) .mini-btn');

  if (motorRotor && motorPwm) {
    let dir = 'fwd'; // 'fwd' | 'rev' | 'stop'
    let pwm = 65;
    let angle = 0;

    function updateMotorUI() {
      const label = dir === 'fwd' ? 'FWD' : dir === 'rev' ? 'REV' : 'STOP';
      if (pwmVal) pwmVal.textContent = `${pwm}%`;
      if (pinEna) pinEna.textContent = dir === 'stop' ? '0%' : `${pwm}%`;
      if (motorReadout) motorReadout.textContent = `${label} • ${dir === 'stop' ? 0 : pwm}% PWM`;

      if (dir === 'fwd') {
        pinIn1.textContent = 'HIGH'; pinIn1.className = 'pin-high';
        pinIn2.textContent = 'LOW'; pinIn2.className = 'pin-low';
        pinState.textContent = 'CW'; pinState.className = 'accent-emerald';
      } else if (dir === 'rev') {
        pinIn1.textContent = 'LOW'; pinIn1.className = 'pin-low';
        pinIn2.textContent = 'HIGH'; pinIn2.className = 'pin-high';
        pinState.textContent = 'CCW'; pinState.className = 'accent-amber';
      } else {
        pinIn1.textContent = 'LOW'; pinIn1.className = 'pin-low';
        pinIn2.textContent = 'LOW'; pinIn2.className = 'pin-low';
        pinState.textContent = 'IDLE'; pinState.className = 'pin-low';
      }
    }

    dirButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        dir = btn.dataset.dir;
        dirButtons.forEach((b) => b.classList.toggle('active', b === btn));
        updateMotorUI();
      });
    });

    motorPwm.addEventListener('input', () => {
      pwm = parseInt(motorPwm.value, 10);
      updateMotorUI();
    });

    updateMotorUI();
    function spinLoop() {
      if (dir !== 'stop' && pwm > 0 && !prefersReducedMotion) {
        const sign = dir === 'fwd' ? 1 : -1;
        angle += sign * (pwm / 100) * 10;
        motorRotor.style.transform = `rotate(${angle.toFixed(1)}deg)`;
      }
      requestAnimationFrame(spinLoop);
    }
    requestAnimationFrame(spinLoop);
  }

  /* ---------- Demo 3: MATLAB Signal Plotter Canvas ---------- */
  const waveCanvas = $('#waveCanvas');
  const waveFreq = $('#waveFreq');
  const waveAmp = $('#waveAmp');
  const freqVal = $('#freqVal');
  const ampVal = $('#ampVal');
  const waveReadout = $('#waveReadout');
  const waveTabs = $$('.wave-tabs .mini-btn');

  if (waveCanvas && waveFreq && waveAmp) {
    const wctx = waveCanvas.getContext('2d');
    let waveType = 'sine';
    let freq = 2.0;
    let amp = 0.8;
    let tShift = 0;

    function updateWaveUI() {
      freqVal.textContent = `${freq.toFixed(1)} Hz`;
      ampVal.textContent = amp.toFixed(2);
      waveReadout.textContent = `f = ${freq.toFixed(1)} Hz • A = ${amp.toFixed(2)}`;
    }

    waveTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        waveType = btn.dataset.wave;
        waveTabs.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    waveFreq.addEventListener('input', () => { freq = parseFloat(waveFreq.value); updateWaveUI(); });
    waveAmp.addEventListener('input', () => { amp = parseFloat(waveAmp.value); updateWaveUI(); });
    updateWaveUI();

    function drawScope() {
      const w = waveCanvas.width;
      const h = waveCanvas.height;
      const mid = h / 2;

      wctx.fillStyle = '#050a0d';
      wctx.fillRect(0, 0, w, h);

      // Graticule grid
      wctx.strokeStyle = 'rgba(52, 211, 153, 0.1)';
      wctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 46) {
        wctx.beginPath(); wctx.moveTo(x, 0); wctx.lineTo(x, h); wctx.stroke();
      }
      for (let y = 0; y <= h; y += 38) {
        wctx.beginPath(); wctx.moveTo(0, y); wctx.lineTo(w, y); wctx.stroke();
      }
      // Center axis
      wctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
      wctx.beginPath(); wctx.moveTo(0, mid); wctx.lineTo(w, mid); wctx.stroke();

      // Waveform trace
      wctx.beginPath();
      wctx.strokeStyle = '#34d399';
      wctx.lineWidth = 2.2;
      wctx.shadowColor = 'rgba(52, 211, 153, 0.65)';
      wctx.shadowBlur = 8;

      const maxA = h * 0.4 * amp;
      for (let x = 0; x <= w; x += 2) {
        const u = x / w;
        const theta = u * Math.PI * 2 * freq - tShift;
        let sample = 0;
        if (waveType === 'sine') {
          sample = Math.sin(theta);
        } else if (waveType === 'square') {
          sample = Math.sin(theta) >= 0 ? 1 : -1;
        } else if (waveType === 'damped') {
          sample = Math.exp(-u * 2.8) * Math.sin(theta * 2.2);
        } else if (waveType === 'am') {
          const env = 0.55 + 0.45 * Math.sin(u * Math.PI * 2 * 1.0 - tShift * 0.35);
          sample = env * Math.sin(theta * 5.0);
        }
        const y = mid - sample * maxA;
        if (x === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
      }
      wctx.stroke();
      wctx.shadowBlur = 0;

      if (!prefersReducedMotion) {
        tShift += 0.055;
        requestAnimationFrame(drawScope);
      }
    }
    drawScope();
  }

  /* ---------- Project Case Study Modal ---------- */
  const caseStudies = {
    headlight: {
      tag: 'PROJECT 01 • EMBEDDED VISION',
      title: 'Segment-Based Intelligent Headlight System',
      summary: 'An adaptive matrix-style automotive headlight prototype aimed at preventing high-beam glare for oncoming vehicles while keeping surrounding lanes illuminated.',
      highlights: [
        'Built around Raspberry Pi 4, Python, OpenCV, and a Camera Module.',
        'Detects oncoming vehicles and dynamically computes which beam zones overlap with the detected vehicle.',
        'Controls 10 independent LED/laser segments to selectively dim glare zones in real time.',
        'Combines computer vision logic with practical embedded hardware actuation.'
      ],
      stack: ['Raspberry Pi 4', 'Python', 'OpenCV', 'Camera Module', '10-Segment LED/Laser Array']
    },
    motor: {
      tag: 'PROJECT 02 • POWER ELECTRONICS',
      title: 'DC Motor Control System (L298N)',
      summary: 'A foundational motor-control circuit enabling reliable direction reversal and speed control for DC motors using the L298N dual H-bridge driver module.',
      highlights: [
        'Engineered clean wiring and H-bridge logic switching using the L298N motor driver.',
        'Demonstrated forward, reverse, and stop control alongside speed regulation concepts.',
        'Deepened practical understanding of current handling, polarity reversal, and motor control circuits.'
      ],
      stack: ['L298N Motor Driver', 'DC Motor', 'H-Bridge Circuit Design', 'PWM Control']
    },
    matlab: {
      tag: 'PROJECT 03 • MODELING & ANALYSIS',
      title: 'MATLAB-Based Simulations (Academic Level)',
      summary: 'A set of academic-level simulations written in MATLAB to plot, verify, and visualize mathematical and electronics concepts.',
      highlights: [
        'Used MATLAB scripting for signal plotting, parameter sweeps, and graphical analysis.',
        'Simulated foundational mathematical and electronics-related models to reinforce coursework.',
        'Developed clarity in translating equations into visual waveform representations.'
      ],
      stack: ['MATLAB', 'Signal Visualization', 'Mathematical Modeling', 'Academic Analysis']
    }
  };

  const modal = $('#projectModal');
  const modalBody = $('#modalBody');
  const modalClose = $('#modalClose');

  function openModal(key) {
    const data = caseStudies[key];
    if (!data || !modal || !modalBody) return;
    modalBody.innerHTML = `
      <span class="mono section-index">${data.tag}</span>
      <h3 id="modalTitle">${data.title}</h3>
      <p>${data.summary}</p>
      <h4>KEY HIGHLIGHTS</h4>
      <ul>${data.highlights.map((item) => `<li>${item}</li>`).join('')}</ul>
      <h4>TOOLS &amp; CONCEPTS</h4>
      <div class="tag-row" style="margin-top:0.65rem;">
        ${data.stack.map((t) => `<span class="chip">${t}</span>`).join('')}
      </div>
    `;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose?.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  $$('.open-modal').forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.dataset.project));
  });
  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  /* ---------- Copy-to-Clipboard Buttons ---------- */
  $$('.copy-btn[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const tmp = document.createElement('textarea');
        tmp.value = value;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      const prev = btn.textContent;
      btn.textContent = 'Copied!';
      showToast(`Copied: ${value}`);
      setTimeout(() => { btn.textContent = prev; }, 1600);
    });
  });

  /* ---------- Contact Form (Pre-filled Mailto) ---------- */
  const contactForm = $('#contactForm');
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#senderName')?.value.trim();
    const email = $('#senderEmail')?.value.trim();
    const message = $('#senderMessage')?.value.trim();

    if (!name || !email || !message) {
      showToast('Please fill in all fields.');
      return;
    }

    const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
    window.location.href = `mailto:vambravillikarankushal2006@gmail.com?subject=${subject}&body=${body}`;
    showToast('Opening your email client...');
    contactForm.reset();
  });

  /* ---------- Subtle Magnetic Hover on Primary CTAs ---------- */
  if (!prefersReducedMotion) {
    $$('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.14;
        const y = (e.clientY - r.top - r.height / 2) * 0.18;
        btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }
})();
