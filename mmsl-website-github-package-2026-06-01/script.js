const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
const filterButtons = document.querySelectorAll("[data-filter]");
const projectCards = document.querySelectorAll("[data-category]");
const form = document.querySelector("[data-form]");
const formNote = document.querySelector("[data-form-note]");

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const setText = (selector, value) => {
  const element = document.querySelector(selector);
  if (element && value !== undefined) element.textContent = value;
};

const setHtml = (selector, value) => {
  const element = document.querySelector(selector);
  if (element && value !== undefined) element.innerHTML = value;
};

const keepLastPhraseTogether = (value, phrase) => {
  const escapedValue = escapeHtml(value);
  const escapedPhrase = escapeHtml(phrase);
  return escapedValue.replace(escapedPhrase, `<span class="nowrap">${escapedPhrase}</span>`);
};

const setImage = (selector, src) => {
  const element = document.querySelector(selector);
  if (element && src) element.src = src;
};

const mapSrc = (query) => `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;

const initScrollEffects = () => {
  const groups = [
    ".section-heading",
    ".trust-item",
    ".about .split-layout > *",
    ".portfolio-entry",
    ".service-card",
    ".timeline li",
    ".testimonial-marquee",
    ".contact-list > *",
    ".contact-form"
  ];
  const elements = [...document.querySelectorAll(groups.join(","))];

  elements.forEach((element, index) => {
    if (element.classList.contains("reveal")) return;
    element.classList.add("reveal");
    element.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 80}ms`);
  });

  if (!("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
  );

  elements.forEach((element) => observer.observe(element));
};

const renderTrust = (items = []) => {
  const grid = document.querySelector(".trust-grid");
  if (!grid || !items.length) return;
  grid.innerHTML = items
    .map(
      (item) => `
        <article class="trust-item">
          <span class="icon-badge">${escapeHtml(item.icon)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.body)}</p>
        </article>
      `
    )
    .join("");
};

const renderTrustAlbum = (items = []) => {
  const album = document.querySelector(".trust-album");
  if (!album || !items.length) return;
  album.innerHTML = items.map((src) => `<img src="${escapeHtml(src)}" alt="" />`).join("");
};

const renderServices = (items = []) => {
  const grid = document.querySelector(".services-grid");
  if (!grid || !items.length) return;
  grid.innerHTML = items
    .map(
      (item) => `
        <article class="service-card">
          <span>${escapeHtml(item.icon)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.body)}</p>
        </article>
      `
    )
    .join("");
};

const renderProcess = (items = []) => {
  const timeline = document.querySelector(".timeline");
  if (!timeline || !items.length) return;
  timeline.innerHTML = items
    .map(
      (item) => `
        <li>
          <span>${escapeHtml(item.number)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.body)}</p>
        </li>
      `
    )
    .join("");
};

const renderTestimonials = (items = []) => {
  const track = document.querySelector(".testimonial-track");
  if (!track || !items.length) return;
  const figure = (item, hidden = false) => `
    <figure${hidden ? ' aria-hidden="true"' : ""}>
      <div class="stars">${escapeHtml(item.stars || "★★★★★")}</div>
      <blockquote>「${escapeHtml(item.quote)}」</blockquote>
      <figcaption>${escapeHtml(item.author)}</figcaption>
    </figure>
  `;
  track.innerHTML = `${items.map((item) => figure(item)).join("")}${items.map((item) => figure(item, true)).join("")}`;
};

const renderPortfolioStyles = (items = []) => {
  const container = document.querySelector(".portfolio-entry-grid");
  if (!container || !items.length) return;
  container.innerHTML = items
    .map(
      (item) => `
        <button
          class="portfolio-entry"
          type="button"
          data-gallery-title="${escapeHtml(item.title)}"
          data-gallery-description="${escapeHtml(item.body)}"
          data-gallery-images="${escapeHtml(JSON.stringify(item.images || []))}"
        >
          <img src="${escapeHtml(item.thumbnail || item.images?.[0] || "")}" alt="${escapeHtml(item.title)} gallery thumbnail" />
          <span>${escapeHtml(item.title)}</span>
        </button>
      `
    )
    .join("");
};

const galleryModal = document.querySelector("[data-gallery-modal]");
const galleryTitle = document.querySelector("#gallery-modal-title");
const galleryDescription = document.querySelector("[data-gallery-description]");
const galleryGrid = document.querySelector("[data-gallery-grid]");

const closeGallery = () => {
  if (!galleryModal) return;
  galleryModal.hidden = true;
  document.body.classList.remove("modal-open");
};

const openGallery = (button) => {
  if (!galleryModal || !galleryGrid) return;
  const title = button.dataset.galleryTitle || "";
  const description = button.dataset.galleryDescription || "";
  const images = JSON.parse(button.dataset.galleryImages || "[]");

  if (galleryTitle) galleryTitle.textContent = title;
  if (galleryDescription) galleryDescription.textContent = description;
  galleryGrid.innerHTML = images
    .map((src, index) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(title)}圖片 ${index + 1}" />`)
    .join("");

  galleryModal.hidden = false;
  document.body.classList.add("modal-open");
  galleryModal.querySelector("[data-gallery-close]")?.focus();
};

const applyCmsContent = (content) => {
  if (!content) return;

  if (content.site) {
    document.title = content.site.title || document.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", content.site.description || "");
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", content.site.title || "");
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", content.site.description || "");
    document.querySelector('meta[property="og:image"]')?.setAttribute("content", content.site.ogImage || "");
    document.querySelector('link[rel="preload"][as="image"]')?.setAttribute("href", content.hero?.image || content.site.ogImage || "");
    setImage(".brand-logo", content.site.logo);
    setText(".site-footer p", content.site.footer);
  }

  if (content.hero) {
    setImage(".hero > img", content.hero.image);
    setHtml(
      ".hero h1",
      `${escapeHtml(content.hero.titleTop)}<span class="desktop-line"><span class="nowrap">${escapeHtml(
        content.hero.titleMain
      )}</span><span class="mobile-block">${escapeHtml(content.hero.titleTail)}</span></span>`
    );
    setText(".hero-copy", content.hero.copy);
    setText(".hero-actions .button-primary", content.hero.cta);
  }

  if (content.trust) {
    setText(".trust .eyebrow", content.trust.eyebrow);
    setHtml("#trust-title", keepLastPhraseTogether(content.trust.title, "我們的專業"));
    renderTrustAlbum(content.trust.album);
    renderTrust(content.trust.items);
  }

  if (content.about) {
    setText(".about .eyebrow", content.about.eyebrow);
    setText("#about-title", content.about.title);
    if (content.about.backgroundImage) {
      document.querySelector(".about")?.style.setProperty("--about-bg", `url("${content.about.backgroundImage}")`);
    }
    const aboutCopy = document.querySelector(".about-copy");
    if (aboutCopy && Array.isArray(content.about.paragraphs)) {
      aboutCopy.innerHTML = content.about.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
    }
  }

  if (content.services) {
    setText(".services .eyebrow", content.services.eyebrow);
    setText("#services-title", content.services.title);
    renderServices(content.services.items);
  }

  if (content.process) {
    setText("#process-title", content.process.title);
    renderProcess(content.process.items);
  }

  if (content.projects) {
    setText("#projects-title", content.projects.title);
    setText("#projects .section-heading p", content.projects.subtitle);
    renderPortfolioStyles(content.projects.styles);
  }

  if (content.testimonials) {
    setText("#testimonials-title", content.testimonials.title);
    renderTestimonials(content.testimonials.items);
  }

  if (content.contact) {
    setText(".contact-info > .eyebrow", content.contact.eyebrow);
    setText("#contact-title", content.contact.title);
    setText(".contact-info > p:not(.eyebrow)", content.contact.subtitle);
    const whatsappLink = document.querySelector('.contact-list a[href^="https://wa.me/"]');
    if (whatsappLink) {
      whatsappLink.href = `https://wa.me/${content.contact.whatsapp || ""}`;
      whatsappLink.childNodes[whatsappLink.childNodes.length - 1].textContent = `\n                ${content.contact.phone || ""}\n              `;
    }
    const emailLink = document.querySelector('.contact-list a[href^="mailto:"]');
    if (emailLink) {
      emailLink.href = `mailto:${content.contact.email || ""}`;
      emailLink.childNodes[emailLink.childNodes.length - 1].textContent = `\n                ${content.contact.email || ""}\n              `;
    }
    setHtml(
      ".address-lines",
      `${escapeHtml(content.contact.addressZh)}<small>${escapeHtml(content.contact.addressEn)}</small>`
    );
    const hoursCard = document.querySelector(".contact-list div:nth-of-type(2)");
    if (hoursCard) hoursCard.childNodes[hoursCard.childNodes.length - 1].textContent = `\n                ${content.contact.hours || ""}\n              `;
    document.querySelector(".map-placeholder iframe")?.setAttribute("src", mapSrc(content.contact.mapQuery || content.contact.addressEn));
  }
};

const loadCmsContent = async () => {
  if (!["http:", "https:"].includes(window.location.protocol)) return;
  const response = await fetch("/api/content", { cache: "no-store" });
  if (!response.ok) throw new Error("Cannot load CMS content");
  applyCmsContent(await response.json());
};

loadCmsContent()
  .catch((error) => console.warn("CMS content unavailable; using static HTML.", error))
  .finally(initScrollEffects);

const setHeaderState = () => {
  header.classList.toggle("scrolled", window.scrollY > 24);
};

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

navToggle.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

nav.addEventListener("click", (event) => {
  if (event.target.matches("a")) {
    nav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  }
});

document.addEventListener("click", (event) => {
  const entry = event.target.closest(".portfolio-entry");
  if (entry) {
    openGallery(entry);
    return;
  }

  if (event.target.matches("[data-gallery-close]") || event.target === galleryModal) {
    closeGallery();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeGallery();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    projectCards.forEach((card) => {
      const shouldShow = filter === "all" || card.dataset.category === filter;
      card.classList.toggle("is-hidden", !shouldShow);
    });
  });
});

const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".site-nav a");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
      });
    });
  },
  { rootMargin: "-45% 0px -50% 0px", threshold: 0.01 }
);

sections.forEach((section) => observer.observe(section));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formNote.textContent = "多謝查詢！我們會盡快與您聯絡確認度尺及報價安排。";
  form.reset();
});
