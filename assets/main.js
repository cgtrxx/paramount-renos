(() => {
  'use strict';
  const toggle = document.querySelector('.menu-toggle'),
    nav = document.querySelector('.nav-links');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute(
        'aria-label',
        open ? 'Close navigation' : 'Open navigation'
      );
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }
  // Start the Projects photo rail at its midpoint; subsequent scrolling is native.
  const gallery = document.querySelector('.project-gallery-track');
  if (gallery) {
    gallery.scrollLeft = (gallery.scrollWidth - gallery.clientWidth) / 2;
  }
  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();
  const form = document.querySelector('form.estimate-form');
  if (form) {
    const status = document.querySelector('#form-status');
    const submitButton = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitButton.disabled) return;
      if (!form.checkValidity()) {
        status.textContent =
          'Please complete the required fields and check your email address.';
        form.reportValidity();
        return;
      }
      const fields = new FormData(form);
      if (fields.has('botcheck')) {
        status.textContent = 'Your request was blocked by spam protection.';
        return;
      }

      submitButton.disabled = true;
      status.textContent = 'Sending your request…';
      try {
        const response = await fetch(form.action, {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(fields)),
          signal: AbortSignal.timeout(15000),
        });
        const result = await response.json();
        if (!response.ok || result.success !== true) {
          status.textContent = response.status === 429
            ? 'Too many requests. Please wait a moment before trying again.'
            : 'Your request could not be sent. Please try again or call Paramount Renovations.';
          return;
        }
        form.reset();
        status.textContent = 'Thanks. Your estimate request was sent.';
      } catch {
        status.textContent = 'We couldn’t confirm your request was sent. Please try again or call Paramount Renovations.';
      } finally {
        submitButton.disabled = false;
}
    });
  }
})();
