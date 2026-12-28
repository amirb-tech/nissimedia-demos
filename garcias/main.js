/* Garcia's Car Detailing - Tulsa, OK */
/* Complete Production JavaScript */

'use strict';

/* =============================================
   UTILITY HELPERS
   ============================================= */
function $(selector, ctx) {
  return (ctx || document).querySelector(selector);
}

function $$(selector, ctx) {
  return Array.from((ctx || document).querySelectorAll(selector));
}

function qs(name) {
  return new URLSearchParams(window.location.search).get(name) || '';
}

/* =============================================
   FOOTER YEAR
   ============================================= */
(function setFooterYear() {
  var el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
})();

/* =============================================
   COOKIE CONSENT BANNER
   ============================================= */
(function initCookieBanner() {
  var banner = document.getElementById('cookie-banner');
  var acceptBtn = document.getElementById('cookie-accept');
  var declineBtn = document.getElementById('cookie-decline');

  if (!banner) return;

  var consent = localStorage.getItem('gcd_cookie_consent');
  if (!consent) {
    // Show after short delay
    setTimeout(function () {
      banner.classList.add('is-visible');
    }, 1200);
  }

  function dismissBanner(value) {
    localStorage.setItem('gcd_cookie_consent', value);
    banner.classList.remove('is-visible');
    setTimeout(function () {
      banner.style.display = 'none';
    }, 400);
  }

  if (acceptBtn) {
    acceptBtn.addEventListener('click', function () {
      dismissBanner('accepted');
    });
  }

  if (declineBtn) {
    declineBtn.addEventListener('click', function () {
      dismissBanner('declined');
    });
  }
})();

/* =============================================
   STICKY HEADER - SCROLL BEHAVIOR
   ============================================= */
(function initStickyHeader() {
  var header = document.getElementById('site-header');
  if (!header) return;

  var lastScroll = 0;
  var scrollThreshold = 10;

  function onScroll() {
    var scrollY = window.scrollY;
    if (scrollY > scrollThreshold) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    lastScroll = scrollY;
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* =============================================
   MOBILE MENU TOGGLE
   ============================================= */
(function initMobileMenu() {
  var toggle = document.getElementById('menu-toggle');
  var nav = document.getElementById('header-nav');
  if (!toggle || !nav) return;

  function closeMenu() {
    toggle.classList.remove('is-active');
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');
  }

  toggle.addEventListener('click', function () {
    var isOpen = nav.classList.contains('is-open');
    if (isOpen) {
      closeMenu();
    } else {
      toggle.classList.add('is-active');
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close navigation menu');
    }
  });

  // Close on nav link click
  $$('a', nav).forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  // Close on outside click
  document.addEventListener('click', function (e) {
    if (!toggle.contains(e.target) && !nav.contains(e.target)) {
      closeMenu();
    }
  });

  // Close on Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });
})();

/* =============================================
   MOBILE CTA BAR - HIDE ON BOOKING SECTION
   ============================================= */
(function initMobileCtaBar() {
  var bar = document.getElementById('mobile-cta-bar');
  var hero = document.getElementById('hero');
  if (!bar) return;

  function onScroll() {
    if (!hero) return;
    var heroBottom = hero.getBoundingClientRect().bottom;
    if (heroBottom < 0) {
      bar.style.transform = 'translateY(0)';
    } else {
      bar.style.transform = 'translateY(100%)';
    }
  }

  bar.style.transition = 'transform 0.3s ease';
  bar.style.transform = 'translateY(100%)';
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* =============================================
   SCROLL FADE ANIMATIONS
   ============================================= */
(function initScrollAnimations() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var elements = $$('.fade-up');

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  elements.forEach(function (el) {
    observer.observe(el);
  });
})();

/* =============================================
   3-STEP BOOKING FLOW
   ============================================= */
(function initBookingFlow() {
  var bookingModule = $('.booking__module');
  if (!bookingModule) return;

  var state = {
    currentStep: 1,
    service: '',
    timing: '',
    name: '',
    phone: ''
  };

  var steps = [
    document.getElementById('step-1'),
    document.getElementById('step-2'),
    document.getElementById('step-3')
  ];

  var progressFill = document.getElementById('progress-fill');
  var stepLabel = document.getElementById('step-label');
  var backBtn = document.getElementById('back-btn');
  var summaryService = document.getElementById('summary-service');
  var summaryTiming = document.getElementById('summary-timing');
  var changeBtn = document.getElementById('change-selection');
  var bookingForm = document.getElementById('booking-form');
  var submitBtn = document.getElementById('submit-btn');
  var btnText = submitBtn ? submitBtn.querySelector('.btn__text') : null;
  var btnLoading = submitBtn ? submitBtn.querySelector('.btn__loading') : null;

  var nameInput = document.getElementById('field-name');
  var phoneInput = document.getElementById('field-phone');
  var errorName = document.getElementById('error-name');
  var errorPhone = document.getElementById('error-phone');

  var progressMap = { 1: '33.33%', 2: '66.66%', 3: '100%' };
  var labelMap = { 1: 'STEP 01 / 03', 2: 'STEP 02 / 03', 3: 'STEP 03 / 03' };

  function goToStep(n, skipScroll) {
    steps.forEach(function (s) {
      if (s) s.hidden = true;
    });

    state.currentStep = n;
    if (steps[n - 1]) steps[n - 1].hidden = false;

    if (progressFill) progressFill.style.width = progressMap[n];
    if (stepLabel) stepLabel.textContent = labelMap[n];

    if (backBtn) {
      if (n > 1) {
        backBtn.hidden = false;
      } else {
        backBtn.hidden = true;
      }
    }

    if (n === 3) {
      if (summaryService) summaryService.textContent = state.service;
      if (summaryTiming) summaryTiming.textContent = state.timing;
    }

    // Scroll module into view on mobile only on user step changes
    if (!skipScroll && window.innerWidth < 1024) {
      setTimeout(function () {
        bookingModule.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 80);
    }
  }

  // Tap card selection - Step 1
  var step1Cards = $$('.booking__tap-card[data-step="1"]');
  step1Cards.forEach(function (card) {
    card.addEventListener('click', function () {
      state.service = card.getAttribute('data-value');

      // Visual feedback before advancing
      step1Cards.forEach(function (c) {
        c.classList.remove('is-selected');
        c.setAttribute('aria-pressed', 'false');
      });
      card.classList.add('is-selected');
      card.setAttribute('aria-pressed', 'true');

      setTimeout(function () {
        goToStep(2);
      }, 220);
    });

    // Keyboard support
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
  });

  // Tap card selection - Step 2
  var step2Cards = $$('.booking__tap-card[data-step="2"]');
  step2Cards.forEach(function (card) {
    card.addEventListener('click', function () {
      state.timing = card.getAttribute('data-value');

      step2Cards.forEach(function (c) {
        c.classList.remove('is-selected');
        c.setAttribute('aria-pressed', 'false');
      });
      card.classList.add('is-selected');
      card.setAttribute('aria-pressed', 'true');

      setTimeout(function () {
        goToStep(3);
      }, 220);
    });

    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
  });

  // Back button
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      if (state.currentStep > 1) {
        goToStep(state.currentStep - 1);
      }
    });
  }

  // Change button in summary
  if (changeBtn) {
    changeBtn.addEventListener('click', function () {
      goToStep(1, true);
    });
  }

  // Form validation helpers
  function isValidPhone(val) {
    var stripped = val.replace(/[\s\-().+]/g, '');
    return /^\d{10,15}$/.test(stripped);
  }

  function validateForm() {
    var valid = true;

    if (nameInput && nameInput.value.trim().length < 2) {
      showError(nameInput, errorName, 'Please enter your name.');
      valid = false;
    } else {
      clearError(nameInput, errorName);
    }

    if (phoneInput && !isValidPhone(phoneInput.value.trim())) {
      showError(phoneInput, errorPhone, 'Please enter a valid 10-digit phone number.');
      valid = false;
    } else {
      clearError(phoneInput, errorPhone);
    }

    return valid;
  }

  function showError(input, errorEl, msg) {
    if (input) input.classList.add('has-error');
    if (errorEl) errorEl.textContent = msg;
  }

  function clearError(input, errorEl) {
    if (input) input.classList.remove('has-error');
    if (errorEl) errorEl.textContent = '';
  }

  // Live validation on blur
  if (nameInput) {
    nameInput.addEventListener('blur', function () {
      if (nameInput.value.trim().length < 2) {
        showError(nameInput, errorName, 'Please enter your name.');
      } else {
        clearError(nameInput, errorName);
      }
    });
    nameInput.addEventListener('input', function () {
      if (nameInput.value.trim().length >= 2) {
        clearError(nameInput, errorName);
      }
    });
  }

  if (phoneInput) {
    phoneInput.addEventListener('blur', function () {
      if (!isValidPhone(phoneInput.value.trim())) {
        showError(phoneInput, errorPhone, 'Please enter a valid 10-digit phone number.');
      } else {
        clearError(phoneInput, errorPhone);
      }
    });
    phoneInput.addEventListener('input', function () {
      if (isValidPhone(phoneInput.value.trim())) {
        clearError(phoneInput, errorPhone);
      }
    });
  }

  // Form submit
  if (bookingForm) {
    bookingForm.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!validateForm()) return;

      state.name = nameInput ? nameInput.value.trim() : '';
      state.phone = phoneInput ? phoneInput.value.trim() : '';

      // Loading state
      if (submitBtn) submitBtn.disabled = true;
      if (btnText) btnText.hidden = true;
      if (btnLoading) btnLoading.hidden = false;

      var params = new URLSearchParams({
        service: state.service,
        timing: state.timing,
        name: state.name,
        phone: state.phone
      });

      setTimeout(function () {
        window.location.href = 'thank-you.html?' + params.toString();
      }, 900);
    });
  }

  // Initialize first step
  goToStep(1, true);
})();

/* =============================================
   THANK-YOU PAGE HYDRATION
   ============================================= */
(function initThankYouPage() {
  if (!document.getElementById('thankyou-service')) return;

  var service = qs('service');
  var timing = qs('timing');
  var name = qs('name');

  var serviceEl = document.getElementById('thankyou-service');
  var timingEl = document.getElementById('thankyou-timing');
  var nameEl = document.getElementById('thankyou-name');
  var pageTitle = document.getElementById('thankyou-title');

  if (serviceEl && service) serviceEl.textContent = service;
  if (timingEl && timing) timingEl.textContent = timing;
  if (nameEl && name) nameEl.textContent = name ? ', ' + name : '';
  if (pageTitle && name) pageTitle.textContent = "You're booked in" + (name ? ', ' + name + '.' : '.');
})();
