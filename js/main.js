/* ==========================================================================
   UNIVERSALROAM.COM — CORE UI & NAVIGATION ORCHESTRATOR (js/main.js)
   ========================================================================== */

(function () {
  const HEADER_OFFSET = 76;

  function smoothScrollToTarget(targetId) {
    if (!targetId || !targetId.startsWith('#')) return;

    if (targetId === '#top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetEl = document.querySelector(targetId);
    if (!targetEl) return;

    const topPos = targetEl.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
    window.scrollTo({
      top: Math.max(0, topPos),
      behavior: 'smooth'
    });
  }

  function highlightActiveNavLink() {
    const navLinks = document.querySelectorAll('.roam-nav__links a[href^="#"]');
    if (!navLinks.length) return;

    const scrollMarker = window.scrollY + HEADER_OFFSET + 80;
    let currentHash = '';

    navLinks.forEach((link) => {
      const hash = link.getAttribute('href');
      if (!hash || hash === '#top') return;
      const section = document.querySelector(hash);
      if (!section) return;

      const top = section.offsetTop;
      const height = section.offsetHeight;
      if (scrollMarker >= top && scrollMarker < top + height) {
        currentHash = hash;
      }
    });

    navLinks.forEach((link) => {
      const isMatch = currentHash && link.getAttribute('href') === currentHash;
      link.classList.toggle('is-active', Boolean(isMatch));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const targetExists = href === '#top' || Boolean(document.querySelector(href));
        if (!targetExists) return;

        e.preventDefault();
        smoothScrollToTarget(href);
      });
    });

    window.addEventListener('scroll', highlightActiveNavLink, { passive: true });
    highlightActiveNavLink();
  });
})();