(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Header scroll state
  const header = document.getElementById('siteHeader') || document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // 2. Mobile menu (index.html hamburger + subpage nav-toggle compatibility)
  const hamburger = document.getElementById('hamburgerBtn');
  const mobileNav = document.getElementById('mobileNav');
  if (hamburger && mobileNav) {
    const toggleMenu = (open) => {
      const next = typeof open === 'boolean' ? open : !mobileNav.classList.contains('open');
      hamburger.classList.toggle('open', next);
      mobileNav.classList.toggle('open', next);
      hamburger.setAttribute('aria-expanded', String(next));
      mobileNav.setAttribute('aria-hidden', String(!next));
    };
    hamburger.addEventListener('click', () => toggleMenu());
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => toggleMenu(false));
    });
  }

  const navToggle = document.querySelector('.nav-toggle');
  const navDrawer = document.querySelector('.nav-drawer');
  const navOverlay = document.querySelector('.nav-overlay');
  const navClose = document.querySelector('.nav-drawer-close');
  if (navToggle && navDrawer) {
    const setDrawer = (open) => {
      navDrawer.classList.toggle('open', open);
      if (navOverlay) navOverlay.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navDrawer.setAttribute('aria-hidden', String(!open));
    };
    navToggle.addEventListener('click', () => setDrawer(true));
    if (navClose) navClose.addEventListener('click', () => setDrawer(false));
    if (navOverlay) navOverlay.addEventListener('click', () => setDrawer(false));
    navDrawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setDrawer(false)));
  }

  // 3. Scroll reveal with immediate safe fallback
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (revealEls.length) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -40px 0px', threshold: 0.05 }
      );
      revealEls.forEach((el) => observer.observe(el));
      // Guarantee all above-the-fold and scrolled sections become visible
      window.setTimeout(() => {
        revealEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 1.15) {
            el.classList.add('visible');
          }
        });
      }, 250);
    }
  }

  // 4. Subtle 3D perspective-tilt on service cards (desktop hover only)
  if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      const sheen = card.querySelector('.service-card-sheen');
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rotY = (x - 0.5) * 7;
        const rotX = (0.5 - y) * 7;
        card.style.transform = 'perspective(900px) rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg) translateY(-2px)';
        if (sheen) {
          sheen.style.background = 'radial-gradient(circle at ' + Math.round(x * 100) + '% ' + Math.round(y * 100) + '%, rgba(232,150,76,0.18), transparent 60%)';
        }
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  // 5. Interactive Before / After Yard-Clearing Comparison Slider
  const sliderWrap = document.getElementById('comparisonSlider');
  const beforeImg = document.getElementById('csBeforeImg');
  const divider = document.getElementById('csDivider');
  const handle = document.getElementById('csHandle');
  const rangeInput = document.getElementById('csRange');
  if (sliderWrap && beforeImg && divider && handle && rangeInput) {
    const updateSlider = (pct) => {
      const clamped = Math.max(0, Math.min(100, Number(pct)));
      beforeImg.style.clipPath = 'inset(0 ' + (100 - clamped) + '% 0 0)';
      divider.style.left = clamped + '%';
      handle.style.left = clamped + '%';
      rangeInput.value = String(Math.round(clamped));
    };
    updateSlider(50);
    rangeInput.addEventListener('input', (e) => updateSlider(e.target.value));
    let dragging = false;
    const setFromClientX = (clientX) => {
      const rect = sliderWrap.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      updateSlider(pct);
    };
    sliderWrap.addEventListener('pointerdown', (e) => {
      dragging = true;
      setFromClientX(e.clientX);
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      setFromClientX(e.clientX);
    });
    window.addEventListener('pointerup', () => {
      dragging = false;
    });
  }

  // 6. Visual 3-Step Tap-Card Quote Flow
  const quoteFlow = document.getElementById('quoteFlow');
  if (quoteFlow) {
    const state = { service: '', timing: '' };
    const stepLabel = document.getElementById('quoteStepLabel');
    const progressFill = document.getElementById('quoteProgressFill');
    const summaryEl = document.getElementById('quoteSelectionSummary');
    const steps = {
      1: document.getElementById('quoteStep1'),
      2: document.getElementById('quoteStep2'),
      3: document.getElementById('quoteStep3'),
    };

    const labels = {
      1: 'Step 1 of 3 / Select Service',
      2: 'Step 2 of 3 / Choose Timeline',
      3: 'Step 3 of 3 / Contact Info',
    };

    const goToStep = (num) => {
      Object.values(steps).forEach((el) => el && el.classList.remove('active'));
      if (steps[num]) steps[num].classList.add('active');
      if (stepLabel) stepLabel.textContent = labels[num];
      if (progressFill) progressFill.style.width = (num * 33.333).toFixed(2) + '%';
      if (num === 3 && summaryEl) {
        summaryEl.textContent = 'Selected: ' + state.service + ' / ' + state.timing;
      }
    };

    // Step 1 auto-advance
    quoteFlow.querySelectorAll('[data-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quoteFlow.querySelectorAll('[data-service]').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.service = btn.getAttribute('data-service') || '';
        window.setTimeout(() => goToStep(2), 140);
      });
    });

    // Step 2 auto-advance
    quoteFlow.querySelectorAll('[data-timing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quoteFlow.querySelectorAll('[data-timing]').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.timing = btn.getAttribute('data-timing') || '';
        window.setTimeout(() => goToStep(3), 140);
      });
    });

    // Back buttons
    quoteFlow.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.getAttribute('data-back') || '1');
        goToStep(target);
      });
    });

    // Step 3 form validation & submit
    const form = document.getElementById('quoteForm');
    const nameInput = document.getElementById('qName');
    const phoneInput = document.getElementById('qPhone');
    const notesInput = document.getElementById('qNotes');
    const errName = document.getElementById('errName');
    const errPhone = document.getElementById('errPhone');
    const submitBtn = document.getElementById('quoteSubmitBtn');

    if (form && nameInput && phoneInput && submitBtn) {
      const clearErr = (input, err) => {
        input.classList.remove('error');
        if (err) err.classList.remove('visible');
      };
      nameInput.addEventListener('input', () => clearErr(nameInput, errName));
      phoneInput.addEventListener('input', () => clearErr(phoneInput, errPhone));

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameVal = nameInput.value.trim();
        const phoneVal = phoneInput.value.trim();
        const digits = phoneVal.replace(/\D/g, '');
        let valid = true;

        if (nameVal.length < 2) {
          nameInput.classList.add('error');
          if (errName) errName.classList.add('visible');
          valid = false;
        }
        if (digits.length < 10) {
          phoneInput.classList.add('error');
          if (errPhone) errPhone.classList.add('visible');
          valid = false;
        }
        if (!valid) return;

        submitBtn.classList.add('btn-loading');
        submitBtn.disabled = true;

        const payload = {
          service: state.service || 'Tree & Landscape Service',
          timing: state.timing || 'This Week',
          name: nameVal,
          phone: phoneVal,
          notes: notesInput ? notesInput.value.trim() : '',
          submittedAt: new Date().toISOString(),
        };
        try {
          sessionStorage.setItem('ddc_quote', JSON.stringify(payload));
        } catch (_err) {
          // Ignore storage restrictions
        }

        window.setTimeout(() => {
          window.location.href = './thank-you.html';
        }, 450);
      });
    }
  }

  // 7. Cookie banner
  const cookieBanner = document.getElementById('cookieBanner');
  if (cookieBanner) {
    try {
      if (localStorage.getItem('ddc_cookie_choice')) {
        cookieBanner.classList.add('hidden');
      }
    } catch (_err) {
      // Ignore storage restrictions
    }
    const dismiss = (choice) => {
      try {
        localStorage.setItem('ddc_cookie_choice', choice);
      } catch (_err) {
        // Ignore storage restrictions
      }
      cookieBanner.classList.add('hidden');
    };
    const acceptBtn = document.getElementById('cookieAccept');
    const essentialBtn = document.getElementById('cookieEssential');
    if (acceptBtn) acceptBtn.addEventListener('click', () => dismiss('all'));
    if (essentialBtn) essentialBtn.addEventListener('click', () => dismiss('essential'));
  }
})();
