/**
 * ============================================================================
 * SAMPLE CONTENT — SWAP OR REMOVE ALL PLACEHOLDERS IN ONE EDIT
 * ============================================================================
 * Every unfinished / sample item on the site lives in this single file:
 *   1. Experience section entries (AlmaBetter role, previous role, second project)
 *   2. Unlinked contact spots (LinkedIn, Résumé)
 *
 * How to replace a sample with real content:
 *   - Update the text fields below and set `isSample: false` (hides the "Sample" badge).
 *   - For LinkedIn or Résumé, set `href` to a real URL or file path (e.g. "assets/resume.pdf")
 *     and set `isSample: false` to render it as a real clickable link.
 *
 * How to remove all sample content in one edit:
 *   - Set `experience: []` and `contact: []`. When `experience` is empty, both the
 *     Experience section and its top nav link are automatically hidden.
 * ============================================================================
 */
(() => {
  'use strict';

  const SAMPLE_CONTENT = {
    experience: [
      {
        dates: 'Month Year to Month Year',
        heading: 'Your role · AlmaBetter',
        summary: 'What you built, who used it, and one result you can back up.',
        isSample: true,
      },
      {
        dates: 'Month Year to Month Year',
        heading: 'Previous role',
        summary: 'What you owned and one result you can back up.',
        isSample: true,
      },
      {
        dates: 'Project two',
        heading: 'A second project of your own',
        summary: 'The problem, what you built, and one result you can back up.',
        isSample: true,
      },
    ],
    contact: [
      {
        label: 'LinkedIn',
        href: null,
        isSample: true,
      },
      {
        label: 'Résumé',
        href: null,
        isSample: true,
      },
    ],
  };

  function createSampleBadge(variant) {
    const badge = document.createElement('span');
    badge.className = variant ? `sample-badge sample-badge--${variant}` : 'sample-badge';
    badge.textContent = 'Sample';
    return badge;
  }

  function renderExperience() {
    const section = document.getElementById('exp');
    const list = document.getElementById('exp-list');
    const navLink = document.querySelector('nav a[href="#exp"]');
    if (!section || !list) return;

    const items = SAMPLE_CONTENT.experience || [];
    if (items.length === 0) {
      section.hidden = true;
      if (navLink) navLink.hidden = true;
      return;
    }

    section.hidden = false;
    if (navLink) navLink.hidden = false;

    const frag = document.createDocumentFragment();
    items.forEach((item) => {
      const row = document.createElement('div');
      row.className = item.isSample ? 'row row--sample' : 'row';

      const dateCol = document.createElement('span');
      dateCol.className = 'row-dates';
      dateCol.textContent = item.dates;

      const body = document.createElement('div');
      const headLine = document.createElement('div');
      headLine.className = 'row-head';

      const h3 = document.createElement('h3');
      h3.textContent = item.heading;
      headLine.appendChild(h3);

      if (item.isSample) {
        headLine.appendChild(createSampleBadge());
      }

      const p = document.createElement('p');
      p.textContent = item.summary;

      body.appendChild(headLine);
      body.appendChild(p);
      row.appendChild(dateCol);
      row.appendChild(body);
      frag.appendChild(row);
    });

    list.replaceChildren(frag);
  }

  function isSafeHref(href) {
    if (typeof href !== 'string') return false;
    const trimmed = href.trim();
    if (!trimmed || trimmed.startsWith('//')) return false;
    if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false;
    const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(trimmed);
    if (schemeMatch) {
      const scheme = schemeMatch[1].toLowerCase();
      return scheme === 'http' || scheme === 'https';
    }
    return true;
  }

  function renderContactPlaceholders() {
    const cta = document.getElementById('contact-cta');
    if (!cta) return;

    const items = SAMPLE_CONTENT.contact || [];
    const frag = document.createDocumentFragment();

    items.forEach((item) => {
      if (isSafeHref(item.href)) {
        const a = document.createElement('a');
        a.className = 'cta-link';
        a.href = item.href.trim();
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = item.label;
        frag.appendChild(a);
        return;
      }

      const wrapper = document.createElement('span');
      wrapper.className = 'cta-sample';

      const text = document.createElement('span');
      text.textContent = item.label;
      wrapper.appendChild(text);

      if (item.isSample) {
        wrapper.appendChild(createSampleBadge('lime'));
      }

      frag.appendChild(wrapper);
    });

    cta.appendChild(frag);
  }

  renderExperience();
  renderContactPlaceholders();
})();
