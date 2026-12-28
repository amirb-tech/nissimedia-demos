(() => {
  "use strict";

  // 1. Header scroll state
  const header = document.getElementById("site-header");
  if (header) {
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // 2. Mobile drawer navigation
  const navToggle = document.getElementById("nav-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  if (navToggle && mobileDrawer) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!open));
      mobileDrawer.hidden = open;
    });
    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navToggle.setAttribute("aria-expanded", "false");
        mobileDrawer.hidden = true;
      });
    });
  }

  // 3. Scroll-linked reveals with graceful visibility guarantee
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reveals = document.querySelectorAll(".reveal");
  if (!reducedMotion && "IntersectionObserver" in window && reveals.length) {
    document.documentElement.classList.add("js-reveal-ready");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
    // Safety net so nothing remains hidden on tall pages or fast scroll
    setTimeout(() => {
      reveals.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) {
          el.classList.add("is-visible");
        }
      });
    }, 600);
  }

  // 4. Interactive Before / After Comparison Slider
  const compareStage = document.getElementById("compare-stage");
  const compareRange = document.getElementById("compare-range");
  if (compareStage && compareRange) {
    const setSplit = (pct) => {
      const clamped = Math.max(5, Math.min(95, Number(pct)));
      compareStage.style.setProperty("--split", clamped + "%");
      compareRange.value = String(Math.round(clamped));
    };

    compareRange.addEventListener("input", (e) => {
      setSplit(e.target.value);
    });

    const updateFromClientX = (clientX) => {
      const rect = compareStage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setSplit(pct);
    };

    let dragging = false;
    compareStage.addEventListener("pointerdown", (e) => {
      dragging = true;
      updateFromClientX(e.clientX);
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });
    window.addEventListener("pointerup", () => {
      dragging = false;
    });
  }

  // 5. Subtle 3D Perspective-Tilt Specular Plates
  if (!reducedMotion) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotY = (px - 0.5) * 6;
        const rotX = (0.5 - py) * 5;
        card.style.transform =
          "perspective(900px) rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg)";
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
      });
    });
  }

  // 6. Visual 3-Step Tap-Card Quote Flow
  const quotePanel = document.getElementById("quote-panel");
  if (quotePanel) {
    const state = {
      step: 1,
      service: "",
      timeline: ""
    };

    const stepLabel = document.getElementById("quote-step-label");
    const progressBar = document.getElementById("quote-progress-bar");
    const steps = quotePanel.querySelectorAll(".quote-step");
    const serviceBadge = document.getElementById("picked-service-badge");
    const fullBadge = document.getElementById("picked-full-badge");

    const labels = {
      1: "STEP 1 OF 3: CHOOSE SERVICE",
      2: "STEP 2 OF 3: PROJECT TIMELINE",
      3: "STEP 3 OF 3: CONTACT DETAILS"
    };

    const goToStep = (num) => {
      state.step = num;
      steps.forEach((s) => {
        const match = Number(s.getAttribute("data-step")) === num;
        s.hidden = !match;
        s.classList.toggle("is-active", match);
      });
      if (stepLabel) stepLabel.textContent = labels[num] || "";
      if (progressBar) progressBar.style.width = ((num / 3) * 100).toFixed(2) + "%";
      if (serviceBadge && state.service) serviceBadge.textContent = state.service;
      if (fullBadge) {
        fullBadge.textContent = [state.service, state.timeline].filter(Boolean).join(" | ");
      }
      if (num === 3) {
        const nameInput = document.getElementById("client-name");
        if (nameInput) setTimeout(() => nameInput.focus(), 120);
      }
    };

    // Service tap cards -> auto-advance to Step 2
    quotePanel.querySelectorAll("[data-pick-service]").forEach((btn) => {
      btn.addEventListener("click", () => {
        quotePanel.querySelectorAll("[data-pick-service]").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        state.service = btn.getAttribute("data-pick-service") || "";
        setTimeout(() => goToStep(2), 140);
      });
    });

    // Timeline tap cards -> auto-advance to Step 3
    quotePanel.querySelectorAll("[data-pick-timeline]").forEach((btn) => {
      btn.addEventListener("click", () => {
        quotePanel.querySelectorAll("[data-pick-timeline]").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        state.timeline = btn.getAttribute("data-pick-timeline") || "";
        setTimeout(() => goToStep(3), 140);
      });
    });

    // Back links
    quotePanel.querySelectorAll("[data-go-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        goToStep(Number(btn.getAttribute("data-go-step")));
      });
    });

    // Service card "Select Scope" buttons jump straight to Step 2
    document.querySelectorAll(".service-select-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.getAttribute("data-service") || "";
        state.service = picked;
        quotePanel.querySelectorAll("[data-pick-service]").forEach((card) => {
          card.classList.toggle("is-selected", card.getAttribute("data-pick-service") === picked);
        });
        goToStep(2);
        const quoteSection = document.getElementById("quote");
        if (quoteSection) quoteSection.scrollIntoView({ behavior: "smooth" });
      });
    });

    // Step 3 form validation, loading state, and redirect to ./thank-you.html
    const form = document.getElementById("quote-form");
    const nameInput = document.getElementById("client-name");
    const phoneInput = document.getElementById("client-phone");
    const errName = document.getElementById("error-name");
    const errPhone = document.getElementById("error-phone");
    const submitBtn = document.getElementById("quote-submit-btn");

    if (form && nameInput && phoneInput && submitBtn) {
      const clearError = (input, errEl) => {
        input.removeAttribute("aria-invalid");
        if (errEl) errEl.textContent = "";
      };

      nameInput.addEventListener("input", () => clearError(nameInput, errName));
      phoneInput.addEventListener("input", () => clearError(phoneInput, errPhone));

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        let valid = true;

        const nameVal = nameInput.value.trim();
        const phoneDigits = phoneInput.value.replace(/\D/g, "");

        if (nameVal.length < 2) {
          nameInput.setAttribute("aria-invalid", "true");
          if (errName) errName.textContent = "Please enter your name.";
          valid = false;
        }
        if (phoneDigits.length < 10) {
          phoneInput.setAttribute("aria-invalid", "true");
          if (errPhone) errPhone.textContent = "Please enter a valid 10-digit phone number.";
          valid = false;
        }

        if (!valid) return;

        submitBtn.classList.add("is-loading");
        submitBtn.disabled = true;

        const payload = {
          service: state.service || "Custom Hardscaping & Patios",
          timeline: state.timeline || "Ready Now",
          name: nameVal,
          phone: phoneInput.value.trim()
        };

        try {
          sessionStorage.setItem("lawnovations_quote", JSON.stringify(payload));
        } catch (_err) {
          // Ignore storage restrictions
        }

        const params = new URLSearchParams({
          service: payload.service,
          timeline: payload.timeline,
          name: payload.name
        });

        setTimeout(() => {
          window.location.href = "./thank-you.html?" + params.toString();
        }, 420);
      });
    }
  }

  // 7. Cookie Notice Banner
  const cookieBanner = document.getElementById("cookie-banner");
  const btnAccept = document.getElementById("cookie-accept");
  const btnEssential = document.getElementById("cookie-essential");
  if (cookieBanner) {
    let saved = null;
    try {
      saved = localStorage.getItem("lawnovations_cookie_pref");
    } catch (_err) {
      saved = null;
    }
    if (!saved) {
      cookieBanner.hidden = false;
    }
    const saveChoice = (choice) => {
      try {
        localStorage.setItem("lawnovations_cookie_pref", choice);
      } catch (_err) {
        // Ignore storage restrictions
      }
      cookieBanner.hidden = true;
    };
    if (btnAccept) btnAccept.addEventListener("click", () => saveChoice("all"));
    if (btnEssential) btnEssential.addEventListener("click", () => saveChoice("essential"));
  }
})();
