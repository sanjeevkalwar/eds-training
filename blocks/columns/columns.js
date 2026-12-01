/*
 * Columns block. Self-contained: it imports nothing from the project scripts.
 *
 * Variants (block options):
 *   (none)        Media and text (50/50): every Column is a row, media on one half, content
 *                 on the other. media-right (default) | media-left | media-alternate
 *   icon-columns  the Columns sit side by side: icon, title, text and CTAs; divider | no-divider
 * Themes: bg-*, title-*, text-* (see columns.css).
 *
 * Authored rows (Universal Editor): every "Column" item is a row with the cells
 *   media (+ alt) | "text" group: description (field "text"), title (+ heading level)
 *   | "ctas" group: CTA 1 link (+ text, + style), CTA 2 link (+ text, + style)
 * Cells are read by their content, so rows authored with the previous columns block (any
 * number of cells holding text, images and links) still render.
 * CTA styles come with each link: the "CTA n style" field is a link type, which the authoring
 * system renders as bold (primary), italic (secondary) or a plain link (tertiary).
 */

const HEADING = 'h1, h2, h3, h4, h5, h6';

/**
 * Moves the Universal Editor instrumentation (data-aue-*, data-richtext-*) between elements.
 * @param {Element} from The element to take the attributes from
 * @param {Element} to The element to move the attributes to
 */
function moveInstrumentation(from, to) {
  if (!from || !to) return;
  [...from.attributes]
    .map(({ nodeName }) => nodeName)
    .filter((name) => name.startsWith('data-aue-') || name.startsWith('data-richtext-'))
    .forEach((name) => {
      to.setAttribute(name, from.getAttribute(name));
      from.removeAttribute(name);
    });
}

/**
 * Creates an element with an optional class name.
 * @param {string} tag The tag name
 * @param {string} [className] The class name
 * @returns {Element}
 */
function createElement(tag, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
}

const hasText = (el) => !!el?.textContent.trim();

/**
 * Whether every bit of text in an element belongs to links.
 * @param {Element} el The element
 * @returns {boolean}
 */
function isLinksOnly(el) {
  const links = [...el.querySelectorAll('a[href]')];
  if (!links.length || links.some((a) => a.querySelector('picture, img'))) return false;
  const linkText = links.map((a) => a.textContent).join('').replace(/\s/g, '');
  return el.textContent.replace(/\s/g, '') === linkText;
}

/**
 * Tells what an authored cell holds.
 * @param {Element} cell The cell
 * @returns {'empty'|'media'|'links'|'content'}
 */
function cellKind(cell) {
  if (!hasText(cell)) return cell.querySelector('picture, img') ? 'media' : 'empty';
  if (isLinksOnly(cell)) return 'links';
  return 'content';
}

/**
 * Reads the authored style of a CTA link: bold (primary), italic (secondary) or plain
 * (tertiary); the page scripts may already have turned that into button classes.
 * @param {Element} a The link
 * @param {Element} container The cell holding the link
 * @returns {'primary'|'secondary'|'tertiary'}
 */
function getLinkStyle(a, container) {
  const wrappedIn = (selector) => {
    for (let el = a.parentElement; el && el !== container; el = el.parentElement) {
      if (el.matches(selector)) return true;
    }
    return false;
  };
  if (wrappedIn('strong, b') || a.classList.contains('primary') || a.classList.contains('accent')) {
    return 'primary';
  }
  if (wrappedIn('em, i') || a.classList.contains('secondary')) return 'secondary';
  return 'tertiary';
}

/**
 * Turns a link into a CTA with the given style.
 * @param {Element} a The link
 * @param {string} style primary, secondary or tertiary
 * @returns {Element}
 */
function toCta(a, style) {
  a.classList.remove('button', 'primary', 'secondary', 'accent');
  a.classList.add('columns-cta', `columns-cta-${style}`);
  if (!a.title) a.title = a.textContent.trim();
  return a;
}

/**
 * Builds the content (title, description, CTAs) of a column from its cells.
 * @param {Element[]} cells The content and links cells, in authored order
 * @returns {Element} The content container
 */
function buildContent(cells) {
  const content = createElement('div', 'columns-content');
  let description;
  const links = [];

  cells.forEach((cell) => {
    const kind = cellKind(cell);
    if (kind === 'links') {
      const cellLinks = [...cell.querySelectorAll('a[href]')]
        .map((a) => toCta(a, getLinkStyle(a, cell)));
      if (cellLinks.length === 1) moveInstrumentation(cell, cellLinks[0]);
      links.push(...cellLinks);
    } else if (kind === 'content') {
      if (!description) {
        description = createElement('div', 'columns-description');
        moveInstrumentation(cell, description);
      }
      description.append(...cell.childNodes);
    }
  });

  let title;
  if (description) {
    title = description.querySelector(`:scope > :is(${HEADING})`);
    title?.classList.add('columns-title');
    // older content: a link on its own (bare, or alone in a paragraph) is a CTA
    if (!links.length) {
      [...description.children].filter((el) => el.matches('a[href]') || isLinksOnly(el))
        .forEach((el) => {
          const found = el.matches('a') ? [el] : [...el.querySelectorAll('a[href]')];
          found.forEach((a) => links.push(toCta(a, getLinkStyle(a, el))));
          if (!el.matches('a')) el.remove();
        });
    }
  }

  if (title) content.append(title);
  if (description) content.append(description);
  if (links.length) {
    const ctas = createElement('div', 'columns-ctas');
    ctas.append(...links);
    content.append(ctas);
  }
  return content;
}

/**
 * Builds one column (a 50/50 row, or a column of the icon columns) from an item row.
 * @param {Element} row The authored row
 * @returns {Element}
 */
function buildColumn(row) {
  const column = createElement('div', 'columns-item');
  moveInstrumentation(row, column);

  const cells = [...row.children];
  const mediaCell = cells.find((cell) => cellKind(cell) === 'media');
  const picture = mediaCell?.querySelector('picture, img');
  if (picture) {
    const media = createElement('div', 'columns-media');
    moveInstrumentation(mediaCell, media);
    media.append(picture);
    column.append(media);
  } else {
    column.classList.add('columns-no-media');
  }

  const content = buildContent(cells.filter((cell) => cell !== mediaCell));
  const panel = createElement('div', 'columns-panel');
  panel.append(content);
  column.append(panel);
  return column;
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const columns = [...block.children].filter((row) => row.children.length).map(buildColumn);
  const list = createElement('div', 'columns-list');
  list.append(...columns);
  block.replaceChildren(list);
  block.style.setProperty('--columns-count', columns.length || 1);
}
