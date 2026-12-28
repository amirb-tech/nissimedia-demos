(() => {
  document.documentElement.classList.add('js-ready');

  // Mobile Menu Drawer
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Scroll Reveal (IntersectionObserver with immediate visibility fallback)
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Subtle 3D Perspective Tilt on Desktop Pointer Devices
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(1000px) rotateX(${(-y * 3.5).toFixed(2)}deg) rotateY(${(x * 3.5).toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  // Draggable Before / After Comparison Slider
  const compareShell = document.getElementById('compareSlider');
  const compareBefore = document.getElementById('compareBefore');
  const compareDivider = document.getElementById('compareDivider');
  if (compareShell && compareBefore && compareDivider) {
    let dragging = false;
    let currentPct = 50;

    const setCompare = (pct) => {
      currentPct = Math.max(5, Math.min(95, pct));
      compareBefore.style.clipPath = `inset(0 ${100 - currentPct}% 0 0)`;
      compareDivider.style.left = `${currentPct}%`;
      compareDivider.setAttribute('aria-valuenow', String(Math.round(currentPct)));
    };

    const updateFromClientX = (clientX) => {
      const rect = compareShell.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setCompare(pct);
    };

    compareShell.addEventListener('pointerdown', (e) => {
      dragging = true;
      compareShell.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });
    compareShell.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });
    const endDrag = () => { dragging = false; };
    compareShell.addEventListener('pointerup', endDrag);
    compareShell.addEventListener('pointercancel', endDrag);

    compareDivider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setCompare(currentPct - 5); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setCompare(currentPct + 5); }
    });
  }

  // 3-Step Visual Tap-Card Estimate Flow
  const wizard = document.getElementById('quoteWizard');
  if (wizard) {
    const panels = wizard.querySelectorAll('.wizard-panel');
    const stepBars = wizard.querySelectorAll('[data-step-bar]');
    const stepLabel = document.getElementById('wizardStepLabel');
    const summaryService = document.getElementById('summaryService');
    const summaryTimeline = document.getElementById('summaryTimeline');

    const state = {
      step: 1,
      service: '',
      timeline: ''
    };

    const goToStep = (nextStep) => {
      state.step = nextStep;
      panels.forEach((p) => {
        p.classList.toggle('is-active', Number(p.dataset.step) === nextStep);
      });
      stepBars.forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.stepBar) <= nextStep);
      });
      if (stepLabel) stepLabel.textContent = `Step ${nextStep} of 3`;
      if (nextStep === 3) {
        if (summaryService) summaryService.textContent = `Service: ${state.service || 'General Scope'}`;
        if (summaryTimeline) summaryTimeline.textContent = `Timeline: ${state.timeline || 'Flexible'}`;
      }
    };

    wizard.querySelectorAll('[data-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.service = btn.getAttribute('data-service') || '';
        wizard.querySelectorAll('[data-service]').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        goToStep(2);
      });
    });

    wizard.querySelectorAll('[data-timeline]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.timeline = btn.getAttribute('data-timeline') || '';
        wizard.querySelectorAll('[data-timeline]').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        goToStep(3);
        const nameInput = document.getElementById('leadName');
        if (nameInput) nameInput.focus();
      });
    });

    wizard.querySelectorAll('[data-prev-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        goToStep(Number(btn.getAttribute('data-prev-step')) || 1);
      });
    });

    // Service card shortcuts scroll to #estimate and pre-select the service
    document.querySelectorAll('[data-pick-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.getAttribute('data-pick-service') || '';
        state.service = picked;
        wizard.querySelectorAll('[data-service]').forEach((b) => {
          b.classList.toggle('is-selected', b.getAttribute('data-service') === picked);
        });
        goToStep(2);
        const section = document.getElementById('estimate');
        if (section) section.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Form validation + loading state -> thank-you.html
    const form = document.getElementById('estimateForm');
    const nameInput = document.getElementById('leadName');
    const phoneInput = document.getElementById('leadPhone');
    const errName = document.getElementById('errName');
    const errPhone = document.getElementById('errPhone');
    const submitBtn = document.getElementById('submitEstimateBtn');

    if (form && nameInput && phoneInput && submitBtn) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        let valid = true;

        const nameVal = nameInput.value.trim();
        const phoneVal = phoneInput.value.trim();
        const digits = phoneVal.replace(/\D/g, '');

        if (nameVal.length < 2) {
          valid = false;
          nameInput.setAttribute('aria-invalid', 'true');
          if (errName) errName.textContent = 'Please enter your name.';
        } else {
          nameInput.removeAttribute('aria-invalid');
          if (errName) errName.textContent = '';
        }

        if (digits.length < 7) {
          valid = false;
          phoneInput.setAttribute('aria-invalid', 'true');
          if (errPhone) errPhone.textContent = 'Please enter a valid phone number.';
        } else {
          phoneInput.removeAttribute('aria-invalid');
          if (errPhone) errPhone.textContent = '';
        }

        if (!valid) return;

        submitBtn.classList.add('is-loading');
        submitBtn.disabled = true;
        const label = submitBtn.querySelector('.btn-label');
        if (label) label.textContent = 'Sending Request...';

        const params = new URLSearchParams({
          service: state.service || 'General Construction',
          timeline: state.timeline || 'Ready to Start',
          name: nameVal
        });

        window.setTimeout(() => {
          window.location.href = `./thank-you.html?${params.toString()}`;
        }, 420);
      });
    }
  }

  // Cookie Consent Banner
  const cookieBanner = document.getElementById('cookieBanner');
  const cookieAccept = document.getElementById('cookieAccept');
  const cookieDismiss = document.getElementById('cookieDismiss');
  if (cookieBanner) {
    try {
      if (!localStorage.getItem('rn_cookie_choice')) {
        cookieBanner.hidden = false;
      }
      const closeBanner = (val) => {
        localStorage.setItem('rn_cookie_choice', val);
        cookieBanner.hidden = true;
      };
      if (cookieAccept) cookieAccept.addEventListener('click', () => closeBanner('accepted'));
      if (cookieDismiss) cookieDismiss.addEventListener('click', () => closeBanner('dismissed'));
    } catch {
      cookieBanner.hidden = true;
    }
  }
})();
