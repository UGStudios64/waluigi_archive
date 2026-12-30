document.addEventListener("DOMContentLoaded", () => {
  const navToggle = document.querySelector(".nav-toggle");
  const siteNav = document.querySelector(".site-nav");
  const navBackdrop = document.querySelector(".nav-backdrop");
  const siteHeader = document.querySelector(".site-header");
  const heroSection = document.querySelector(".hero");

  function setNavState(isOpen) {
    document.body.classList.toggle("nav-open", isOpen);
    if (siteNav) siteNav.classList.toggle("open", isOpen);
    if (navBackdrop) navBackdrop.classList.toggle("open", isOpen);
    if (navToggle) navToggle.setAttribute("aria-expanded", String(isOpen));
  }

  if (navToggle) {
    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = !document.body.classList.contains("nav-open");
      setNavState(isOpen);
    });
  }

  if (navBackdrop) {
    navBackdrop.addEventListener("click", () => setNavState(false));
  }

  if (siteNav) {
    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavState(false));
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
      setNavState(false);
    }
  });

  if (siteHeader && heroSection && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        siteHeader.classList.toggle("is-compact", !entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(heroSection);
  }
});