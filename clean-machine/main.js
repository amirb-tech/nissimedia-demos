/**
 * Clean Machine Mobile Auto Detail
 * Main JavaScript
 * Plain ES6, no frameworks, no build step.
 */

(function () {
  'use strict';

  /* ================================================================
     UTILITY
  ================================================================ */
  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }
  function $$(sel, ctx) {
    return Array.from((ctx || document).querySelectorAll(sel));
  }
  function qs(url, key) {
    try {
      return new URLSearchParams(url.split('?')[1] || '').get(key) || '';
    } catch (e) {
      return '';
    }
  }

  /* ================================================================
     COOKIE BANNER
  ================================================================ */
  (function initCookie() {
    var banner = $('#cookieBanner');
    var acceptBtn = $('#cookieAccept');
    if (!banner) return;

    if (localStorage.getItem('cm_cookie_accepted')) {
      banner.classList.add('hidden');
      return;
    }

    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        localStorage.setItem('cm_cookie_accepted', '1');
        banner.classList.add('hidden');
      });
    }
  })();

  /* ================================================================
     STICKY HEADER ON SCROLL
  ================================================================ */
  (function initHeader() {
    var header = $('#siteHeader');
    if (!header) return;
    var lastY = 0;
    function onScroll() {
      var y = window.scrollY;
      if (y > 10) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
      lastY = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();

  /* ================================================================
     MOBILE MENU TOGGLE
  ================================================================ */
  (function initMobileMenu() {
    var toggle = $('#mobileMenuToggle');
    var menu = $('#mobileMenu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', function () {
      var isOpen = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isOpen));
      toggle.classList.toggle('open', !isOpen);
      if (isOpen) {
        menu.setAttribute('hidden', '');
      } else {
        menu.removeAttribute('hidden');
      }
    });

    $$('[data-close-menu]', menu).forEach(function (link) {
      link.addEventListener('click', function () {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.classList.remove('open');
        menu.setAttribute('hidden', '');
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.classList.remove('open');
        menu.setAttribute('hidden', '');
        toggle.focus();
      }
    });
  })();

  /* ================================================================
     3-STEP BOOKING FLOW
  ================================================================ */
  (function initBookingFlow() {
    var step1El = $('#bookStep1');
    var step2El = $('#bookStep2');
    var step3El = $('#bookStep3');
    if (!step1El) return;

    var state = {
      service: null,
      serviceName: '',
      timing: null,
      timingName: ''
    };

    var serviceNames = [
      'Ceramic Coating',
      'Paint Correction',
      'Full Interior and Exterior',
      'Maintenance Wash'
    ];

    var timingNames = [
      'Sedan / Coupe',
      'SUV / Truck',
      'This Week',
      'Weekend Mobile Visit'
    ];

    var progressText = $('#progressText');
    var progressSteps = $$('.progress-step', $('#progressSteps'));

    function updateProgress(step) {
      var labels = [
        'Step 1 of 3: Pick Your Service',
        'Step 2 of 3: Vehicle and Timing',
        'Step 3 of 3: Lock In Your Slot'
      ];
      if (progressText) progressText.textContent = labels[step - 1];
      progressSteps.forEach(function (el, i) {
        el.classList.remove('active', 'completed');
        var num = parseInt(el.getAttribute('data-step'), 10);
        if (num < step) el.classList.add('completed');
        if (num === step) el.classList.add('active');
      });
    }

    function showStep(num, shouldScroll) {
      if (typeof shouldScroll === 'undefined') shouldScroll = true;
      [step1El, step2El, step3El].forEach(function (el, i) {
        if (i + 1 === num) {
          el.classList.remove('hidden');
          el.removeAttribute('hidden');
        } else {
          el.classList.add('hidden');
        }
      });
      updateProgress(num);
      var section = $('#book');
      if (shouldScroll && section) {
        setTimeout(function () {
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
      }
    }

    /* Step 1: service tap cards */
    var step1Cards = $$('[data-step1-index]', step1El);
    step1Cards.forEach(function (card) {
      card.addEventListener('click', function () {
        var idx = parseInt(card.getAttribute('data-step1-index'), 10);
        state.service = idx;
        state.serviceName = serviceNames[idx];

        step1Cards.forEach(function (c) {
          c.setAttribute('aria-selected', 'false');
        });
        card.setAttribute('aria-selected', 'true');

        setTimeout(function () {
          showStep(2);
        }, 120);
      });

      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          card.click();
        }
      });
    });

    /* Step 2: timing tap cards */
    var step2Cards = $$('[data-step2-index]', step2El);
    step2Cards.forEach(function (card) {
      card.addEventListener('click', function () {
        var idx = parseInt(card.getAttribute('data-step2-index'), 10);
        state.timing = idx;
        state.timingName = timingNames[idx];

        step2Cards.forEach(function (c) {
          c.setAttribute('aria-selected', 'false');
        });
        card.setAttribute('aria-selected', 'true');

        updateSummary();
        setTimeout(function () {
          showStep(3);
        }, 120);
      });

      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          card.click();
        }
      });
    });

    /* Back buttons */
    var backTo1 = $('#backToStep1');
    var backTo2 = $('#backToStep2');
    if (backTo1) backTo1.addEventListener('click', function () { showStep(1); });
    if (backTo2) backTo2.addEventListener('click', function () { showStep(2); });

    /* Summary change buttons */
    $$('[data-goto]', step3El).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = parseInt(btn.getAttribute('data-goto'), 10);
        showStep(target);
      });
    });

    function updateSummary() {
      var svcEl = $('#summaryService');
      var timEl = $('#summaryTiming');
      if (svcEl) svcEl.textContent = state.serviceName || 'Not selected';
      if (timEl) timEl.textContent = state.timingName || 'Not selected';
    }

    /* Form validation and submit */
    var form = $('#bookingForm');
    var nameInput = $('#inputName');
    var phoneInput = $('#inputPhone');
    var nameError = $('#nameError');
    var phoneError = $('#phoneError');
    var submitBtn = $('#submitBtn');

    function validatePhone(val) {
      var stripped = val.replace(/\D/g, '');
      return stripped.length >= 10;
    }

    function showError(input, errorEl, msg) {
      input.classList.add('error');
      errorEl.textContent = msg;
    }

    function clearError(input, errorEl) {
      input.classList.remove('error');
      errorEl.textContent = '';
    }

    if (nameInput) {
      nameInput.addEventListener('input', function () {
        if (nameInput.value.trim().length > 0) clearError(nameInput, nameError);
      });
    }

    if (phoneInput) {
      phoneInput.addEventListener('input', function () {
        if (validatePhone(phoneInput.value)) clearError(phoneInput, phoneError);
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var valid = true;

        if (!nameInput.value.trim()) {
          showError(nameInput, nameError, 'Please enter your name.');
          valid = false;
        } else {
          clearError(nameInput, nameError);
        }

        if (!validatePhone(phoneInput.value)) {
          showError(phoneInput, phoneError, 'Please enter a valid 10-digit phone number.');
          valid = false;
        } else {
          clearError(phoneInput, phoneError);
        }

        if (!valid) return;

        /* Loading state */
        var labelEl = submitBtn.querySelector('.btn-label');
        var spinnerEl = submitBtn.querySelector('.btn-spinner');
        if (labelEl) labelEl.textContent = 'Sending...';
        if (spinnerEl) spinnerEl.removeAttribute('hidden');
        submitBtn.disabled = true;

        var params = new URLSearchParams({
          service: state.serviceName || '',
          timing: state.timingName || '',
          name: nameInput.value.trim()
        });

        setTimeout(function () {
          window.location.href = 'thank-you.html?' + params.toString();
        }, 500);
      });
    }

    /* Pre-select service from services section buttons */
    $$('[data-preselect]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        var idx = parseInt(btn.getAttribute('data-preselect'), 10);
        if (isNaN(idx)) return;
        state.service = idx;
        state.serviceName = serviceNames[idx];
        step1Cards.forEach(function (c) {
          c.setAttribute('aria-selected', String(parseInt(c.getAttribute('data-step1-index'), 10) === idx));
        });
        updateSummary();
        showStep(1);
      });
    });

    /* Init */
    showStep(1, false);
  })();

  /* ================================================================
     SMOOTH SCROLL FOR ANCHOR LINKS (supplement native scroll-behavior)
  ================================================================ */
  (function initSmoothScroll() {
    $$('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var id = link.getAttribute('href').slice(1);
        if (!id) return;
        var target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        var headerH = 60;
        var top = target.getBoundingClientRect().top + window.scrollY - headerH;
        window.scrollTo({ top: top, behavior: 'smooth' });
      });
    });
  })();

})();
