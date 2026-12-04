
import { createElement } from '../../scripts/aem.js';

const DEFAULT_HEADING = 'You may also like...';

/**
 * Get the authored value from a Crosswalk field.
 * AEM content references are rendered as anchor elements.
 */
function getFieldValue(field) {
  if (!field) return '';

  const link = field.querySelector('a');

  if (link) {
    return link.getAttribute('href') || '';
  }

  return field.textContent.trim();
}

/**
 * Read the title and description from the referenced page.
 */
async function getPageMetadata(url) {
  const pageURL = new URL(url, window.location.href);

  // This implementation expects pages on the same EDS origin.
  if (pageURL.origin !== window.location.origin) {
    throw new Error('Article URL must belong to the same site.');
  }

  const response = await fetch(pageURL.href);

  if (!response.ok) {
    throw new Error(`Unable to load ${pageURL.href}`);
  }

  const html = await response.text();

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const title =
    doc.querySelector('meta[property="og:title"]')?.content
    || doc.querySelector('title')?.textContent.trim()
    || '';

  const description =
    doc.querySelector('meta[name="description"]')?.content
    || doc.querySelector('meta[property="og:description"]')?.content
    || '';

  return {
    title,
    description,
    url: pageURL.href,
  };
}

/**
 * Create one article card.
 */
function createArticleCard(article) {
  const card = createElement('div', {
    class: 'article-related-links-card',
  });

  const link = createElement('a', {
    class: 'article-related-links-card-link',
    href: article.url,
    'aria-label': article.title || 'Read related article',
  });

  const title = createElement('h4');
  title.textContent = article.title || 'Read article';

  link.append(title);

  const description = createElement('p');
  description.textContent = article.description || '';

  card.append(link, description);

  return card;
}

/**
 * Decorate article-related-links block.
 */
export default async function decorate(block) {
  // Read the authored Crosswalk fields.
  const fields = [...block.children];

  const headingText =
    getFieldValue(fields[0]) || DEFAULT_HEADING;

  const articleURLs = [
    getFieldValue(fields[1]),
    getFieldValue(fields[2]),
    getFieldValue(fields[3]),
  ].filter(Boolean);

  // Create the block structure.
  const container = createElement('div', {
    class: 'article-related-links-container',
  });

  const heading = createElement('h2', {
    class: 'article-related-links-heading',
  });

  heading.textContent = headingText;

  const cardsContainer = createElement('div', {
    class: 'article-related-links-cards',
  });

  container.append(heading, cardsContainer);

  // Remove the original Crosswalk authoring markup.
  block.replaceChildren(container);

  // Fetch all three page metadata records in parallel.
  const articles = await Promise.all(
    articleURLs.map(async (url) => {
      try {
        return await getPageMetadata(url);
      } catch (error) {
        // Keep the block functional if one article fails.
        // eslint-disable-next-line no-console
        console.error('Related article metadata error:', error);

        return {
          title: '',
          description: '',
          url: new URL(url, window.location.href).href,
        };
      }
    }),
  );

  // Render the cards.
  articles.forEach((article) => {
    cardsContainer.append(createArticleCard(article));
  });
}
