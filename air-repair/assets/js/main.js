/* =============================================================
   AIR REPAIR HEATING AND COOLING - MAIN.JS
   ============================================================= */

(function () {
  'use strict';

  /* ---- UTILITY: Safe querySelector ---- */
  function qs(selector, parent) {
    return (parent || document).querySelector(selector);
  }
  function qsa(selector, parent) {
    return Array.from((parent || document).querySelectorAll(selector));
  }

  /* ---- HEADER SCROLL STATE ---- */
  var header = qs('#site-header');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 10) {
        header.style.background = 'rgba(15, 23, 36, 0.98)';
      } else {
        header.style.background = 'rgba(15, 23, 36, 0.95)';
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- MOBILE MENU ---- */
  var menuToggle = qs('#menuToggle');
  var mobileMenu = qs('#mobileMenu');

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      var isOpen = menuToggle.classList.toggle('is-open');
      mobileMenu.classList.toggle('is-open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    });

    /* Close menu on nav link click */
    qsa('.mobile-nav-link', mobileMenu).forEach(function (link) {
      link.addEventListener('click', function () {
        menuToggle.classList.remove('is-open');
        mobileMenu.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
      });
    });

    /* Close on outside click */
    document.addEventListener('click', function (e) {
      if (
        mobileMenu.classList.contains('is-open') &&
        !menuToggle.contains(e.target) &&
        !mobileMenu.contains(e.target)
      ) {
        menuToggle.classList.remove('is-open');
        mobileMenu.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
      }
    });
  }

  /* ---- SCROLL REVEAL ---- */
  var revealEls = qsa('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  /* ---- 3-STEP REQUEST FLOW ---- */
  var flowState = {
    service: '',
    timing: '',
    currentStep: 1
  };

  var step1El = qs('#step1');
  var step2El = qs('#step2');
  var step3El = qs('#step3');
  var progressFill = qs('#progressFill');
  var progressLabel = qs('#progressLabel');
  var progressBar = qs('.flow-progress');

  function setProgress(step) {
    var pct = (step / 3) * 100;
    if (progressFill) progressFill.style.width = pct + '%';
    if (progressLabel) progressLabel.textContent = 'STEP ' + step + ' OF 3';
    if (progressBar) {
      progressBar.setAttribute('aria-valuenow', step);
      progressBar.setAttribute('aria-label', 'Step ' + step + ' of 3');
    }
  }

  function showStep(toStep) {
    var steps = [step1El, step2El, step3El];
    steps.forEach(function (s, idx) {
      if (!s) return;
      var isTarget = (idx + 1) === toStep;
      s.classList.remove('exiting');
      if (isTarget) {
        s.classList.add('active');
        s.setAttribute('aria-hidden', 'false');
        s.style.opacity = '';
        s.style.transform = '';
      } else {
        s.classList.remove('active');
        s.setAttribute('aria-hidden', 'true');
      }
    });
    setProgress(toStep);
    flowState.currentStep = toStep;
    if (toStep === 3) {
      updateSummary();
      var nameInput = qs('#fullName') || qs('#name') || qs('input[name="name"]');
      if (nameInput) {
        setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 80);
      }
    }
  }

  /* Step 1: Service card selection */
  var serviceTapCards = qsa('.service-tap-card');
  serviceTapCards.forEach(function (card) {
    card.addEventListener('click', function () {
      var serviceVal = card.getAttribute('data-service');
      flowState.service = serviceVal;

      serviceTapCards.forEach(function (c) { c.classList.remove('selected'); });
      card.classList.add('selected');

      /* Auto-advance after brief visual feedback */
      setTimeout(function () {
        showStep(2);
      }, 280);
    });

    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
  });

  /* Step 2: Timing card selection */
  var timingCards = qsa('.timing-card');
  timingCards.forEach(function (card) {
    card.addEventListener('click', function () {
      var timingVal = card.getAttribute('data-timing');
      flowState.timing = timingVal;

      timingCards.forEach(function (c) { c.classList.remove('selected'); });
      card.classList.add('selected');

      /* Update summary in step 3 */
      updateSummary();

      setTimeout(function () {
        showStep(3);
      }, 280);
    });

    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
  });

  /* Back buttons */
  var backToStep1 = qs('#backToStep1');
  var backToStep2 = qs('#backToStep2');

  if (backToStep1) {
    backToStep1.addEventListener('click', function () {
      showStep(1);
    });
  }
  if (backToStep2) {
    backToStep2.addEventListener('click', function () {
      showStep(2);
    });
  }

  /* Change selection (step 3 chip) */
  var changeSelectionBtn = qs('#changeSelection');
  if (changeSelectionBtn) {
    changeSelectionBtn.addEventListener('click', function () {
      showStep(1);
    });
  }

  function updateSummary() {
    var svcEl = qs('#summaryService');
    var timEl = qs('#summaryTiming');
    if (svcEl) svcEl.textContent = flowState.service || '';
    if (timEl) timEl.textContent = flowState.timing || '';
  }

  /* ---- FORM VALIDATION AND SUBMISSION ---- */
  var contactForm = qs('#contactForm');
  var submitBtn = qs('#submitBtn');

  function validatePhone(val) {
    var stripped = val.replace(/[\s\-().+]/g, '');
    return /^\d{7,15}$/.test(stripped);
  }

  function validateZip(val) {
    return val === '' || /^\d{5}$/.test(val);
  }

  function setFieldError(inputId, errorId, msg) {
    var input = qs('#' + inputId);
    var errorEl = qs('#' + errorId);
    if (input) {
      if (msg) {
        input.classList.add('has-error');
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.classList.remove('has-error');
        input.setAttribute('aria-invalid', 'false');
      }
    }
    if (errorEl) {
      errorEl.textContent = msg || '';
    }
  }

  function clearAllErrors() {
    setFieldError('fullName', 'fullNameError', '');
    setFieldError('phoneNumber', 'phoneError', '');
    setFieldError('zipCode', 'zipError', '');
  }

  /* Live validation on blur */
  var fullNameInput = qs('#fullName');
  var phoneInput = qs('#phoneNumber');
  var zipInput = qs('#zipCode');

  if (fullNameInput) {
    fullNameInput.addEventListener('blur', function () {
      if (!fullNameInput.value.trim()) {
        setFieldError('fullName', 'fullNameError', 'Please enter your full name.');
      } else {
        setFieldError('fullName', 'fullNameError', '');
      }
    });
    fullNameInput.addEventListener('input', function () {
      if (fullNameInput.value.trim()) {
        setFieldError('fullName', 'fullNameError', '');
      }
    });
  }

  if (phoneInput) {
    phoneInput.addEventListener('blur', function () {
      if (!phoneInput.value.trim()) {
        setFieldError('phoneNumber', 'phoneError', 'Please enter your phone number.');
      } else if (!validatePhone(phoneInput.value)) {
        setFieldError('phoneNumber', 'phoneError', 'Please enter a valid phone number.');
      } else {
        setFieldError('phoneNumber', 'phoneError', '');
      }
    });
    phoneInput.addEventListener('input', function () {
      if (validatePhone(phoneInput.value)) {
        setFieldError('phoneNumber', 'phoneError', '');
      }
    });
  }

  if (zipInput) {
    zipInput.addEventListener('blur', function () {
      if (zipInput.value && !validateZip(zipInput.value)) {
        setFieldError('zipCode', 'zipError', 'Please enter a valid 5-digit ZIP code.');
      } else {
        setFieldError('zipCode', 'zipError', '');
      }
    });
    zipInput.addEventListener('input', function () {
      if (validateZip(zipInput.value)) {
        setFieldError('zipCode', 'zipError', '');
      }
    });
  }

  if (contactForm && submitBtn) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      clearAllErrors();

      var nameVal = fullNameInput ? fullNameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';
      var zipVal = zipInput ? zipInput.value.trim() : '';

      var hasErrors = false;

      if (!nameVal) {
        setFieldError('fullName', 'fullNameError', 'Please enter your full name.');
        hasErrors = true;
      }

      if (!phoneVal) {
        setFieldError('phoneNumber', 'phoneError', 'Please enter your phone number.');
        hasErrors = true;
      } else if (!validatePhone(phoneVal)) {
        setFieldError('phoneNumber', 'phoneError', 'Please enter a valid phone number.');
        hasErrors = true;
      }

      if (zipVal && !validateZip(zipVal)) {
        setFieldError('zipCode', 'zipError', 'Please enter a valid 5-digit ZIP code.');
        hasErrors = true;
      }

      if (hasErrors) {
        /* Focus first error */
        var firstError = contactForm.querySelector('.has-error');
        if (firstError) firstError.focus();
        return;
      }

      /* Show loading state */
      var submitText = qs('.submit-text', submitBtn);
      var submitLoading = qs('.submit-loading', submitBtn);
      if (submitText) submitText.style.display = 'none';
      if (submitLoading) submitLoading.style.display = 'inline';
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');

      /* Build redirect URL */
      var params = new URLSearchParams();
      params.set('service', flowState.service || 'General Service');
      params.set('timing', flowState.timing || 'Flexible');
      params.set('name', nameVal);

      /* Simulate async submission delay */
      setTimeout(function () {
        window.location.href = 'thank-you.html?' + params.toString();
      }, 400);
    });
  }

  /* ---- COOKIE CONSENT ---- */
  var cookieBanner = qs('#cookieBanner');
  var cookieAccept = qs('#cookieAccept');
  var cookieDecline = qs('#cookieDecline');
  var COOKIE_KEY = 'ar_cookie_consent';

  function hideCookieBanner() {
    if (cookieBanner) {
      cookieBanner.classList.remove('is-visible');
      cookieBanner.setAttribute('aria-hidden', 'true');
      setTimeout(function () {
        cookieBanner.style.display = 'none';
      }, 400);
    }
  }

  function initCookieBanner() {
    if (!cookieBanner) return;
    var stored = localStorage.getItem(COOKIE_KEY);
    if (!stored) {
      setTimeout(function () {
        cookieBanner.style.display = 'block';
        /* Trigger reflow */
        void cookieBanner.offsetHeight;
        cookieBanner.classList.add('is-visible');
        cookieBanner.setAttribute('aria-hidden', 'false');
      }, 1200);
    } else {
      cookieBanner.style.display = 'none';
    }
  }

  if (cookieAccept) {
    cookieAccept.addEventListener('click', function () {
      localStorage.setItem(COOKIE_KEY, 'accepted');
      hideCookieBanner();
    });
  }

  if (cookieDecline) {
    cookieDecline.addEventListener('click', function () {
      localStorage.setItem(COOKIE_KEY, 'declined');
      hideCookieBanner();
    });
  }

  initCookieBanner();

  /* ---- SMOOTH SCROLL FOR ANCHOR LINKS ---- */
  document.addEventListener('click', function (e) {
    var anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    var href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    var target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();
    var headerOffset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
    var top = target.getBoundingClientRect().top + window.pageYOffset - headerOffset;

    window.scrollTo({ top: top, behavior: 'smooth' });

    /* Close mobile menu if open */
    if (menuToggle && mobileMenu && mobileMenu.classList.contains('is-open')) {
      menuToggle.classList.remove('is-open');
      mobileMenu.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('aria-hidden', 'true');
    }
  });

  /* ---- ADD REVEAL CLASS TO ELIGIBLE ELEMENTS ---- */
  var revealTargets = qsa([
    '.proof-strip',
    '.split-section',
    '.services-section .section-header',
    '.service-row',
    '.request-header',
    '.coverage-section .section-header',
    '.coverage-grid',
    '.hours-ledger',
    '.footer-inner'
  ].join(','));

  revealTargets.forEach(function (el) {
    if (!el.classList.contains('reveal')) {
      el.classList.add('reveal');
    }
  });

  /* Re-init observer for newly added reveal elements */
  if ('IntersectionObserver' in window) {
    revealTargets.forEach(function (el) {
      if (!el.classList.contains('is-visible')) {
        var obs = new IntersectionObserver(
          function (entries, obs) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
        );
        obs.observe(el);
      }
    });
  } else {
    revealTargets.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  /* ---- PHONE NUMBER FORMATTING ---- */
  if (phoneInput) {
    phoneInput.addEventListener('input', function () {
      var val = phoneInput.value.replace(/\D/g, '');
      if (val.length >= 10) {
        var formatted = '(' + val.slice(0, 3) + ') ' + val.slice(3, 6) + '-' + val.slice(6, 10);
        phoneInput.value = formatted;
      }
    });
  }

  /* ---- STICKY MOBILE BAR VISIBILITY ---- */
  var mobileCTABar = qs('#mobileCTABar');
  if (mobileCTABar) {
    var heroSection = qs('#hero');
    var barObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (window.innerWidth < 768) {
            mobileCTABar.style.transform = entry.isIntersecting ? 'translateY(100%)' : 'translateY(0)';
          }
        });
      },
      { threshold: 0.3 }
    );
    if (heroSection) {
      mobileCTABar.style.transition = 'transform 220ms ease';
      mobileCTABar.style.transform = 'translateY(0)';
      barObserver.observe(heroSection);
    }
  }

})();