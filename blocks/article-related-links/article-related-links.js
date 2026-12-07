import { moveInstrumentation } from '../../scripts/ue.js';

const DEFAULT_HEADING = 'You may also like...';
const METADATA_TIMEOUT = 8000;

function fieldValue(field) {
  if (!field) return { href: '', source: null };
  const link = field.querySelector('a[href]');
  const source = link
    || field.querySelector('[data-aue-prop], [data-richtext-prop]')
    || field;
  return { href: link?.getAttribute('href') || field.textContent.trim(), source };
}

function normalizePageURL(url) {
  try {
    const pageURL = new URL(url, window.location.href);
    if (!['http:', 'https:'].includes(pageURL.protocol)
      || pageURL.origin !== window.location.origin) return null;
    return pageURL;
  } catch {
    return null;
  }
}

async function getMetadata(pageURL) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), METADATA_TIMEOUT);
  try {
    const response = await fetch(pageURL.href, { signal: controller.signal });
    if (!response.ok) throw new Error(`Unable to load ${pageURL.pathname}`);
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return {
      title: doc.querySelector('meta[property="og:title"]')?.content
        || doc.querySelector('title')?.textContent.trim()
        || pageURL.pathname.split('/').filter(Boolean).pop()
        || 'Read article',
      description: doc.querySelector('meta[name="description"]')?.content
        || doc.querySelector('meta[property="og:description"]')?.content
        || '',
      url: pageURL.href,
    };
  } finally {
    clearTimeout(timeout);
  }
}

function articleCard(article, source) {
  const card = document.createElement('div');
  card.className = 'article-related-links-card';
  const link = document.createElement('a');
  link.className = 'article-related-links-card-link';
  link.href = article.url;
  link.setAttribute('aria-label', article.title);
  moveInstrumentation(source, link);
  const heading = document.createElement('h3');
  heading.textContent = article.title;
  link.append(heading);
  const description = document.createElement('p');
  description.textContent = article.description;
  card.append(link, description);
  return card;
}

export default async function decorate(block) {
  const [headingField, ...linkFields] = [...block.children];
  const headingReference = fieldValue(headingField);
  const headingText = headingReference.href || DEFAULT_HEADING;
  const references = linkFields.slice(0, 3)
    .map(fieldValue)
    .map(({ href, source }) => ({ pageURL: normalizePageURL(href), source }))
    .filter(({ pageURL }) => pageURL);
  const heading = document.createElement('h2');
  heading.className = 'article-related-links-heading';
  heading.textContent = headingText;
  moveInstrumentation(headingReference.source, heading);
  const cards = document.createElement('div');
  cards.className = 'article-related-links-cards';
  const container = document.createElement('div');
  container.className = 'article-related-links-container';
  container.append(heading, cards);
  block.replaceChildren(container);

  const articles = await Promise.all(references.map(async ({ pageURL, source }) => {
    let article;
    try {
      article = await getMetadata(pageURL);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Related article metadata error:', error);
      article = {
        title: pageURL.pathname.split('/').filter(Boolean).pop() || 'Read article',
        description: '',
        url: pageURL.href,
      };
    }
    return { article, source };
  }));
  articles.forEach(({ article, source }) => cards.append(articleCard(article, source)));
}
