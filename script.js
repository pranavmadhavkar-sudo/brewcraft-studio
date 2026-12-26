document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  initMenuFilter();
  initQuickOrderTray();
  initRoastGuide();
  initReservationForm();
  updateCopyrightYear();
});

/**
 * Accessible mobile navigation drawer with keyboard and outside-click dismissal.
 */
function initMobileNav() {
  const toggleBtn = document.getElementById("nav-toggle");
  const navMenu = document.getElementById("nav-menu");
  if (!toggleBtn || !navMenu) return;

  const setExpanded = (expanded) => {
    toggleBtn.setAttribute("aria-expanded", String(expanded));
    toggleBtn.setAttribute(
      "aria-label",
      expanded ? "Close navigation menu" : "Open navigation menu"
    );
    navMenu.classList.toggle("is-open", expanded);
  };

  toggleBtn.addEventListener("click", () => {
    const isExpanded = toggleBtn.getAttribute("aria-expanded") === "true";
    setExpanded(!isExpanded);
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setExpanded(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggleBtn.getAttribute("aria-expanded") === "true") {
      setExpanded(false);
      toggleBtn.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (
      toggleBtn.getAttribute("aria-expanded") === "true" &&
      !navMenu.contains(event.target) &&
      !toggleBtn.contains(event.target)
    ) {
      setExpanded(false);
    }
  });
}

/**
 * Accessible category filtering and initial 6-item collapse for the 33-item Menu.
 */
function initMenuFilter() {
  const INITIAL_ALL_LIMIT = 6;
  const menuSection = document.getElementById("menu");
  const tabs = Array.from(document.querySelectorAll(".menu-tab"));
  const cards = Array.from(document.querySelectorAll("#menu-grid .menu-card"));
  const statusEl = document.getElementById("menu-status");
  const menuMore = document.getElementById("menu-more");
  const toggleBtn = document.getElementById("menu-toggle-btn");
  if (!tabs.length || !cards.length) return;

  const categoryLabels = {
    all: "all categories",
    coffee: "Filter & Specialty Coffee",
    chai: "Desi Chai & Infusions",
    shakes: "Cold & Thick Shakes",
    snacks: "Indian Snacks & Bites",
    desserts: "Desserts & Bakery"
  };

  let activeCategory = "all";
  let isAllExpanded = false;

  const renderMenu = (animateReveal = false) => {
    tabs.forEach((tab) => {
      const isSelected = (tab.dataset.category || "all") === activeCategory;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
    });

    let visibleCount = 0;
    cards.forEach((card, index) => {
      card.hidden = false;
      card.classList.remove("is-revealing");

      let shouldHide = false;
      if (activeCategory === "all") {
        shouldHide = !isAllExpanded && index >= INITIAL_ALL_LIMIT;
      } else {
        shouldHide = card.dataset.category !== activeCategory;
      }

      card.classList.toggle("is-hidden", shouldHide);
      if (!shouldHide) {
        visibleCount += 1;
        if (animateReveal && activeCategory === "all" && index >= INITIAL_ALL_LIMIT) {
          card.classList.add("is-revealing");
        }
      }
    });

    if (menuMore && toggleBtn) {
      if (activeCategory === "all" && cards.length > INITIAL_ALL_LIMIT) {
        menuMore.hidden = false;
        toggleBtn.setAttribute("aria-expanded", String(isAllExpanded));
        toggleBtn.textContent = isAllExpanded
          ? "Show Less"
          : `View Full Menu (${cards.length} items)`;
      } else {
        menuMore.hidden = true;
      }
    }

    if (statusEl) {
      if (activeCategory === "all") {
        statusEl.textContent = isAllExpanded
          ? `Showing all ${cards.length} handcrafted menu items`
          : `Showing ${visibleCount} featured items of ${cards.length} total`;
      } else {
        statusEl.textContent = `Showing ${visibleCount} items in ${
          categoryLabels[activeCategory] || activeCategory
        }`;
      }
    }
  };

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      isAllExpanded = !isAllExpanded;
      renderMenu(isAllExpanded);

      if (!isAllExpanded && menuSection) {
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        menuSection.scrollIntoView({
          behavior: prefersReduced ? "auto" : "smooth",
          block: "start"
        });
      }
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      const nextCategory = tab.dataset.category || "all";
      if (nextCategory === "all") {
        isAllExpanded = false;
      }
      activeCategory = nextCategory;
      renderMenu(false);
    });

    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        const nextTab = tabs[nextIndex];
        const nextCategory = nextTab.dataset.category || "all";
        if (nextCategory === "all") {
          isAllExpanded = false;
        }
        activeCategory = nextCategory;
        renderMenu(false);
        nextTab.focus();
      }
    });
  });

  renderMenu(false);
}

/**
 * Lightweight Quick Order / Table Request cart with WhatsApp order builder.
 */
function initQuickOrderTray() {
  const cards = Array.from(document.querySelectorAll("#menu-grid .menu-card"));
  const tray = document.getElementById("order-tray");
  const trayCount = document.getElementById("tray-count");
  const trayTotal = document.getElementById("tray-total");
  const trayItemsEl = document.getElementById("tray-items");
  const whatsappLink = document.getElementById("tray-whatsapp");
  const attachBtn = document.getElementById("tray-reserve-btn");
  const clearBtn = document.getElementById("tray-clear-btn");
  const messageField = document.getElementById("res-message");
  const visitSection = document.getElementById("visit");

  if (!cards.length || !tray) return;

  const cart = new Map();

  const renderCardAction = (card) => {
    const id = card.dataset.id;
    const name = card.dataset.name;
    const actionWrap = card.querySelector(".menu-card__action");
    if (!actionWrap) return;

    const existing = cart.get(id);
    actionWrap.innerHTML = "";

    if (!existing) {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn-add";
      addBtn.setAttribute("aria-label", `Add ${name} to order`);
      addBtn.textContent = "+ Add";
      addBtn.addEventListener("click", () => updateQty(card, 1));
      actionWrap.appendChild(addBtn);
      return;
    }

    const stepper = document.createElement("div");
    stepper.className = "qty-control";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.className = "qty-control__btn";
    decBtn.setAttribute("aria-label", `Decrease quantity of ${name}`);
    decBtn.textContent = "−";
    decBtn.addEventListener("click", () => updateQty(card, -1));

    const valSpan = document.createElement("span");
    valSpan.className = "qty-control__val";
    valSpan.textContent = String(existing.qty);

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.className = "qty-control__btn";
    incBtn.setAttribute("aria-label", `Increase quantity of ${name}`);
    incBtn.textContent = "+";
    incBtn.addEventListener("click", () => updateQty(card, 1));

    stepper.append(decBtn, valSpan, incBtn);
    actionWrap.appendChild(stepper);
  };

  const formatOrderText = () => {
    let totalItems = 0;
    let totalAmount = 0;
    const lines = [];

    cart.forEach((item) => {
      totalItems += item.qty;
      const lineTotal = item.qty * item.price;
      totalAmount += lineTotal;
      lines.push(`${item.qty}x ${item.name} (₹${lineTotal})`);
    });

    return { totalItems, totalAmount, lines };
  };

  const renderTray = () => {
    const { totalItems, totalAmount, lines } = formatOrderText();

    if (totalItems === 0) {
      tray.hidden = true;
      trayItemsEl.innerHTML = "";
      return;
    }

    tray.hidden = false;
    trayCount.textContent = `${totalItems} ${totalItems === 1 ? "item" : "items"}`;
    trayTotal.textContent = `₹${totalAmount}`;
    trayItemsEl.innerHTML = "";

    cart.forEach((item, id) => {
      const li = document.createElement("li");
      li.className = "order-tray__pill";

      const label = document.createElement("span");
      label.textContent = `${item.qty} × ${item.name}`;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "order-tray__remove";
      removeBtn.setAttribute("aria-label", `Remove ${item.name} from order`);
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        cart.delete(id);
        const card = cards.find((c) => c.dataset.id === id);
        if (card) renderCardAction(card);
        renderTray();
      });

      li.append(label, removeBtn);
      trayItemsEl.appendChild(li);
    });

    if (whatsappLink) {
      const waText = `Namaste BrewCraft Studio! Here is my café order:%0A${encodeURIComponent(
        lines.join("\n")
      )}%0ATotal: ₹${totalAmount}`;
      whatsappLink.href = `https://wa.me/918041238890?text=${waText}`;
    }
  };

  const updateQty = (card, delta) => {
    const id = card.dataset.id;
    const name = card.dataset.name;
    const price = Number(card.dataset.price || 0);
    const current = cart.get(id);
    const nextQty = (current ? current.qty : 0) + delta;

    if (nextQty <= 0) {
      cart.delete(id);
    } else {
      cart.set(id, { id, name, price, qty: nextQty });
    }

    renderCardAction(card);
    renderTray();
  };

  cards.forEach((card) => renderCardAction(card));

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      cart.clear();
      cards.forEach((card) => renderCardAction(card));
      renderTray();
    });
  }

  if (attachBtn) {
    attachBtn.addEventListener("click", () => {
      const { totalAmount, lines } = formatOrderText();
      if (messageField && lines.length) {
        messageField.value = `Pre-order request: ${lines.join(", ")} (Est. Total: ₹${totalAmount})`;
      }
      if (visitSection) {
        visitSection.scrollIntoView({ behavior: "smooth" });
      }
      const nameInput = document.getElementById("res-name");
      if (nameInput) {
        setTimeout(() => nameInput.focus(), 350);
      }
    });
  }
}

/**
 * Interactive Roast Guide switching Light, Medium, and Dark Indian coffee roasts.
 */
function initRoastGuide() {
  const buttons = Array.from(document.querySelectorAll(".roast-btn"));
  if (!buttons.length) return;

  const profiles = {
    light: {
      kicker: "Ratnagiri Estate Lot • Agtron 72",
      heading: "Light Roast Profile",
      beanNote: "First Crack + 45s",
      desc: "Dropped soon after first crack to spotlight Chikmagalur’s high-elevation fruit clarity, jasmine aromatics, and crisp honey sweetness.",
      flavor: "Wild blossom honey, poached pear, sweet lime & jasmine",
      method: "Hario V60 Pour-Over, Chemex & Espresso Tonic",
      temp: "93°C – 95°C (200°F – 203°F)",
      acidityText: "High • Crisp",
      acidityWidth: "85%",
      bodyText: "Tea-like & Silky",
      bodyWidth: "45%",
      sweetText: "Blossom Honey",
      sweetWidth: "78%"
    },
    medium: {
      kicker: "Bababudangiri & Coorg Blend • Agtron 58",
      heading: "Medium Roast Profile",
      beanNote: "Balanced Maillard",
      desc: "Developed slowly through caramelisation to marry natural fruit brightness with Kolhapur jaggery and toasted hazelnut sweetness.",
      flavor: "Cane jaggery, toasted hazelnut, red plum & milk chocolate",
      method: "Espresso, AeroPress, Spiced Cardamom Latte & Coorg Cold Brew",
      temp: "90°C – 92°C (194°F – 198°F)",
      acidityText: "Moderate • Round",
      acidityWidth: "56%",
      bodyText: "Creamy & Balanced",
      bodyWidth: "74%",
      sweetText: "Jaggery & Caramel",
      sweetWidth: "88%"
    },
    dark: {
      kicker: "Traditional Chikmagalur Kaapi • Agtron 44",
      heading: "Dark Roast Profile",
      beanNote: "Pre-Second Crack",
      desc: "Roasted deeper for rich bittersweet depth and syrupy crema—crafted to shine through Brass Davara Filter Kaapi and milk brews.",
      flavor: "70% dark cacao, roasted walnut, smoked jaggery & warm spice",
      method: "South Indian Brass Davara Filter, Moka Pot & French Press",
      temp: "87°C – 89°C (188°F – 192°F)",
      acidityText: "Low • Mellow",
      acidityWidth: "26%",
      bodyText: "Full & Velvety",
      bodyWidth: "94%",
      sweetText: "Bittersweet Cacao",
      sweetWidth: "70%"
    }
  };

  const elements = {
    kicker: document.getElementById("roast-kicker"),
    heading: document.getElementById("roast-heading"),
    beanNote: document.getElementById("roast-bean-note"),
    desc: document.getElementById("roast-desc"),
    flavor: document.getElementById("roast-flavor"),
    method: document.getElementById("roast-method"),
    temp: document.getElementById("roast-temp"),
    acidityText: document.getElementById("roast-acidity-text"),
    acidityBar: document.getElementById("roast-acidity-bar"),
    bodyText: document.getElementById("roast-body-text"),
    bodyBar: document.getElementById("roast-body-bar"),
    sweetText: document.getElementById("roast-sweet-text"),
    sweetBar: document.getElementById("roast-sweet-bar")
  };

  const renderRoast = (key) => {
    const profile = profiles[key];
    if (!profile) return;

    buttons.forEach((btn) => {
      const isSelected = btn.dataset.roast === key;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });

    elements.kicker.textContent = profile.kicker;
    elements.heading.textContent = profile.heading;
    elements.beanNote.textContent = profile.beanNote;
    elements.desc.textContent = profile.desc;
    elements.flavor.textContent = profile.flavor;
    elements.method.textContent = profile.method;
    elements.temp.textContent = profile.temp;
    elements.acidityText.textContent = profile.acidityText;
    elements.acidityBar.style.width = profile.acidityWidth;
    elements.bodyText.textContent = profile.bodyText;
    elements.bodyBar.style.width = profile.bodyWidth;
    elements.sweetText.textContent = profile.sweetText;
    elements.sweetBar.style.width = profile.sweetWidth;
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => renderRoast(btn.dataset.roast));
  });
}

/**
 * Accessible Table Reservation Form validation and confirmation message.
 */
function initReservationForm() {
  const form = document.getElementById("reserve-form");
  if (!form) return;

  const nameInput = document.getElementById("res-name");
  const contactInput = document.getElementById("res-contact");
  const dateInput = document.getElementById("res-date");
  const guestsInput = document.getElementById("res-guests");
  const messageInput = document.getElementById("res-message");
  const confirmation = document.getElementById("form-confirmation");

  const errors = {
    name: document.getElementById("err-name"),
    contact: document.getElementById("err-contact"),
    date: document.getElementById("err-date"),
    guests: document.getElementById("err-guests")
  };

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayIso = `${yyyy}-${mm}-${dd}`;
  dateInput.min = todayIso;
  if (!dateInput.value) {
    dateInput.value = todayIso;
  }

  const setFieldError = (input, errorEl, message) => {
    if (errorEl) errorEl.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
  };

  const isValidContact = (value) => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const digitsOnly = value.replace(/[\s\-()+]/g, "");
    const phonePattern = /^\d{10,15}$/;
    return emailPattern.test(value) || phonePattern.test(digitsOnly);
  };

  const validateAll = () => {
    let valid = true;
    let firstInvalid = null;

    if (nameInput.value.trim().length < 2) {
      setFieldError(nameInput, errors.name, "Please enter your full name (at least 2 characters).");
      valid = false;
      firstInvalid = firstInvalid || nameInput;
    } else {
      setFieldError(nameInput, errors.name, "");
    }

    if (!isValidContact(contactInput.value.trim())) {
      setFieldError(contactInput, errors.contact, "Enter a valid email address or 10-digit phone number.");
      valid = false;
      firstInvalid = firstInvalid || contactInput;
    } else {
      setFieldError(contactInput, errors.contact, "");
    }

    if (!dateInput.value || dateInput.value < todayIso) {
      setFieldError(dateInput, errors.date, "Please choose today or an upcoming date.");
      valid = false;
      firstInvalid = firstInvalid || dateInput;
    } else {
      setFieldError(dateInput, errors.date, "");
    }

    if (!guestsInput.value) {
      setFieldError(guestsInput, errors.guests, "Please select the number of guests.");
      valid = false;
      firstInvalid = firstInvalid || guestsInput;
    } else {
      setFieldError(guestsInput, errors.guests, "");
    }

    if (firstInvalid) {
      firstInvalid.focus();
    }
    return valid;
  };

  [
    [nameInput, errors.name],
    [contactInput, errors.contact],
    [dateInput, errors.date],
    [guestsInput, errors.guests]
  ].forEach(([input, errorEl]) => {
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") {
        setFieldError(input, errorEl, "");
      }
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    confirmation.hidden = true;

    if (!validateAll()) return;

    const guestName = nameInput.value.trim();
    const guestContact = contactInput.value.trim();
    const guestDate = new Date(`${dateInput.value}T00:00:00`).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
    const guestCount = guestsInput.options[guestsInput.selectedIndex].text;
    const note = messageInput.value.trim();

    confirmation.innerHTML = "";
    const titleEl = document.createElement("p");
    const strongEl = document.createElement("strong");
    strongEl.textContent = "Namaste! Table Request Confirmed";
    titleEl.appendChild(strongEl);

    const detailsEl = document.createElement("p");
    detailsEl.textContent = `Thank you, ${guestName}. Your table for ${guestCount} on ${guestDate} is booked. Confirmation has been noted for ${guestContact}.${note ? ` Request note: "${note}"` : ""}`;
    detailsEl.style.marginTop = "6px";

    confirmation.append(titleEl, detailsEl);
    confirmation.hidden = false;

    form.reset();
    dateInput.value = todayIso;
    guestsInput.value = "2";
  });
}

function updateCopyrightYear() {
  const yearEl = document.getElementById("copyright-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}
