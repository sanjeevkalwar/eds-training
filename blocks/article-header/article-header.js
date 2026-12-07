import { moveInstrumentation } from '../../scripts/ue.js';

const SHARE_LINKS = [
  {
    label: 'Facebook',
    text: 'f',
    href: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    label: 'X',
    text: 'X',
    href: (url, title) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  },
  {
    label: 'LinkedIn',
    text: 'in',
    href: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  },
  {
    label: 'Email',
    text: '@',
    href: (url, title) => `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`,
  },
];

function fieldSource(element) {
  if (!element) return null;
  if ([...element.attributes].some(({ name }) => (
    name.startsWith('data-aue-') || name.startsWith('data-richtext-')
  ))) return element;
  return element.querySelector('[data-aue-prop], [data-richtext-prop]') || element;
}

export default function decorate(block) {
  const [headingCell, dateCell, variantCell] = [...block.children];
  const titleOnly = variantCell?.textContent.trim().toLowerCase() === 'title-only';
  const heading = headingCell?.querySelector('h1') || headingCell;
  const date = dateCell?.querySelector('p') || dateCell;

  if (heading?.nodeType === 1) {
    const title = document.createElement('h1');
    moveInstrumentation(fieldSource(headingCell), title);
    title.append(...heading.childNodes);
    headingCell?.replaceChildren(title);
  }

  if (date) {
    const dateSource = fieldSource(dateCell);
    if (dateSource !== date) moveInstrumentation(dateSource, date);
    date.classList.add('article-header-date');
  }
  variantCell?.remove();

  if (titleOnly) {
    dateCell?.remove();
    return;
  }

  const share = document.createElement('div');
  share.className = 'article-header-share';
  const label = document.createElement('span');
  label.className = 'share-label';
  label.textContent = 'Share';
  share.append(label);

  SHARE_LINKS.forEach(({ label: linkLabel, text, href }) => {
    const link = document.createElement('a');
    link.className = `share-icon ${linkLabel.toLowerCase()}`;
    link.href = href(window.location.href, document.title);
    link.setAttribute('aria-label', `Share via ${linkLabel}`);
    link.title = `Share via ${linkLabel}`;
    link.textContent = text;
    if (linkLabel !== 'Email') {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    share.append(link);
  });

  block.append(share);
}
