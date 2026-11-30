import { moveInstrumentation } from '../../scripts/scripts.js';

let heroCount = 0;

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

/**
 * Whether a cell holds only an image (no text).
 * @param {Element} cell The cell
 * @returns {boolean}
 */
function isImageCell(cell) {
  return !!cell?.querySelector('picture') && !cell.textContent.trim();
}

/**
 * Wraps a picture in the media container used as background or side image.
 * @param {Element} picture The picture element
 * @returns {Element} The media container
 */
function createMedia(picture) {
  const media = createElement('div', 'hero-media');
  media.append(picture);
  return media;
}

/**
 * Marks the first heading as the hero title and paragraphs that only hold links as CTAs.
 * The first CTA is primary, every other CTA is secondary.
 * @param {Element} content The content container
 */
function decorateContent(content) {
  content.querySelector('h1, h2, h3, h4, h5, h6')?.classList.add('hero-title');

  let ctaIndex = 0;
  content.querySelectorAll('p').forEach((p) => {
    const links = [...p.querySelectorAll('a[href]')];
    if (!links.length || links.some((a) => a.querySelector('img'))) return;
    const linkText = links.map((a) => a.textContent).join('').replace(/\s/g, '');
    if (p.textContent.replace(/\s/g, '') !== linkText) return;

    p.className = 'hero-ctas';
    links.forEach((a) => {
      a.classList.remove('button', 'primary', 'secondary', 'accent');
      a.classList.add('hero-cta', ctaIndex === 0 ? 'hero-cta-primary' : 'hero-cta-secondary');
      ctaIndex += 1;
    });
  });
}

/**
 * Builds the content container, reusing the authored cell to keep its UE instrumentation.
 * @param {Element} [cell] The authored rich text cell
 * @returns {Element}
 */
function createContent(cell) {
  const content = cell || createElement('div');
  content.className = 'hero-content';
  decorateContent(content);
  return content;
}

/**
 * Reads a tab item row. Cells are label, image and content, in that order;
 * empty cells may be missing, so the image is found by its content.
 * @param {Element} row The tab item row
 * @returns {{row: Element, labelCell: Element, picture: Element, contentCell: Element}}
 */
function parseTab(row) {
  const cells = [...row.children];
  const imageCell = cells.find(isImageCell);
  const others = cells.filter((cell) => cell !== imageCell);
  const labelCell = others.length > 1 ? others[0] : null;
  const contentCell = others.length ? others[others.length - 1] : null;
  return {
    row,
    labelCell,
    picture: imageCell?.querySelector('picture'),
    contentCell,
  };
}

/**
 * Builds the tabbed hero: a stage with background(s) and tab panels, followed by a tab list.
 * @param {Element} block The block element
 * @param {Element} stage The stage container
 * @param {Element} inner The inner (content width) container
 * @param {Element[]} tabRows The authored tab item rows
 * @param {Element} [sharedPicture] The block level background image
 */
function buildTabs(block, stage, inner, tabRows, sharedPicture) {
  heroCount += 1;
  const idPrefix = `hero-${heroCount}`;
  const perTabBackground = block.classList.contains('per-tab-background');
  const tabs = tabRows.map(parseTab);

  const fallbackPicture = sharedPicture || tabs.find((tab) => tab.picture)?.picture;
  if (!fallbackPicture) block.classList.add('hero-no-media');
  if (!perTabBackground && fallbackPicture) stage.prepend(createMedia(fallbackPicture));

  const panels = createElement('div', 'hero-panels');
  const tablist = createElement('div', 'hero-tablist');
  tablist.setAttribute('role', 'tablist');

  const buttons = [];
  const panelEls = [];

  const activate = (index, focus = false) => {
    buttons.forEach((button, i) => {
      const selected = i === index;
      button.setAttribute('aria-selected', selected);
      button.tabIndex = selected ? 0 : -1;
      button.classList.toggle('active', selected);
      panelEls[i].hidden = !selected;
    });
    if (focus) buttons[index].focus();
  };

  tabs.forEach((tab, index) => {
    const panel = createElement('div', 'hero-panel');
    moveInstrumentation(tab.row, panel);
    panel.id = `${idPrefix}-panel-${index + 1}`;
    panel.setAttribute('role', 'tabpanel');

    if (perTabBackground) {
      // a tab without its own image falls back to the block image (or the first tab image)
      const picture = tab.picture || fallbackPicture?.cloneNode(true);
      if (picture) panel.append(createMedia(picture));
    }

    const content = createContent(tab.contentCell);
    panel.append(content);
    panels.append(panel);
    panelEls.push(panel);

    const button = createElement('button', 'hero-tab');
    button.type = 'button';
    button.id = `${idPrefix}-tab-${index + 1}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    const label = tab.labelCell?.textContent.trim()
      || content.querySelector('.hero-title')?.textContent.trim()
      || `Tab ${index + 1}`;
    button.textContent = label;
    if (tab.labelCell) moveInstrumentation(tab.labelCell, button);
    panel.setAttribute('aria-labelledby', button.id);
    button.addEventListener('click', () => activate(index));
    tablist.append(button);
    buttons.push(button);
  });

  tablist.addEventListener('keydown', (e) => {
    const current = buttons.indexOf(document.activeElement);
    if (current < 0) return;
    let next;
    if (e.key === 'ArrowRight') next = (current + 1) % buttons.length;
    else if (e.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    else return;
    e.preventDefault();
    activate(next, true);
  });

  // show the tab an author selects in the Universal Editor
  block.addEventListener('aue:ui-select', (e) => {
    if (!e.detail?.selected) return;
    const target = block.querySelector(`[data-aue-resource="${e.detail.resource}"]`) || e.target;
    const panel = target?.closest?.('.hero-panel');
    const button = target?.closest?.('.hero-tab');
    const index = panel ? panelEls.indexOf(panel) : buttons.indexOf(button);
    if (index >= 0) activate(index);
  });

  inner.append(panels);
  block.replaceChildren(stage, tablist);
  activate(0);
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const isTabs = block.classList.contains('with-tabs');
  const isNoImage = block.classList.contains('no-image');

  let picture;
  let contentCell;
  const tabRows = [];

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length > 1) {
      tabRows.push(row);
      return;
    }
    const [cell] = cells;
    if (!cell) return;
    if (isImageCell(cell)) {
      picture = picture || cell.querySelector('picture');
      return;
    }
    // the content is the last single cell row (the image row comes first, even when empty)
    contentCell = cell;
  });

  const stage = createElement('div', 'hero-stage');
  const inner = createElement('div', 'hero-inner');
  stage.append(inner);

  if (isTabs && tabRows.length) {
    buildTabs(block, stage, inner, tabRows, picture);
    return;
  }

  if (picture && !isNoImage) stage.prepend(createMedia(picture));
  else block.classList.add('hero-no-media');
  inner.append(createContent(contentCell));
  block.replaceChildren(stage);
}
