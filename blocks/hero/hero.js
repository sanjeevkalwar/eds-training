/*
 * Hero block. Self-contained: it imports nothing from the project scripts.
 *
 * Authored rows (Universal Editor model "hero"):
 *   row 1: image (+ alt)
 *   row 2: the "text" group in one cell: description (field "text"), title (+ heading level)
 *   row 3: the "ctas" group in one cell: CTA 1 link (+ text, + style), CTA 2 link (+ text, + style)
 * With tabs: every "Hero Tab" item is a row with the cells label | image (+ alt) | text | ctas.
 * The description keeps the field name "text" so content authored before the separate fields
 * existed (heading, text and links in that one rich text field) still renders. Cells are read
 * by their content: the first heading is the title, links (with or without a paragraph around
 * them) are the CTAs, in order CTA 1, CTA 2.
 * CTA styles come with each link: the "CTA n style" field is a link type, which the authoring
 * system renders as bold (primary), italic (secondary) or a plain link (tertiary). Links that
 * are part of older rich text content get the variant default style.
 */

let heroCount = 0;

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
 * Whether every bit of text in an element belongs to links (a link or button field).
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
 * @returns {'empty'|'image'|'title'|'links'|'description'}
 */
function cellKind(cell) {
  const picture = cell.querySelector('picture');
  if (!hasText(cell)) return picture ? 'image' : 'empty';
  if (isLinksOnly(cell)) return 'links';
  const elements = [...cell.children];
  // a text field renders plain text; a title field with a heading level renders one heading
  if (!elements.length) return 'title';
  if (elements.length === 1 && elements[0].matches(HEADING)) return 'title';
  return 'description';
}

/**
 * Builds the title element from a title cell.
 * @param {Element} cell The title cell
 * @returns {Element}
 */
function createTitle(cell) {
  let title = cell.querySelector(HEADING);
  if (!title) {
    title = createElement('h2');
    title.append(...cell.childNodes);
  }
  title.classList.add('hero-title');
  moveInstrumentation(cell, title);
  return title;
}

/**
 * Reads the authored style of a CTA link field: its link type is rendered as bold (primary)
 * or italic (secondary) around the link, and the page scripts may have turned that into
 * button classes; a plain link is tertiary.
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
 * Turns a link into a CTA element with the given style.
 * @param {Element} a The link
 * @param {string} style primary, secondary or tertiary
 * @returns {Element}
 */
function toCta(a, style) {
  a.classList.remove('button', 'primary', 'secondary', 'accent');
  a.classList.add('hero-cta', `hero-cta-${style}`);
  if (!a.title) a.title = a.textContent.trim();
  return a;
}

/**
 * The default CTA styles of a variant, for links in older rich text content.
 * @param {Element} block The block element
 * @returns {string[]} The styles of the first and the following links
 */
function getDefaultCtaStyles(block) {
  if (block.classList.contains('with-tabs')) return ['tertiary', 'tertiary'];
  if (block.classList.contains('no-image')) return ['secondary', 'tertiary'];
  return ['primary', 'secondary'];
}

/**
 * Builds the hero content (title, description, CTAs) from the authored cells.
 * @param {Element[]} cells The content cells, in authored order
 * @param {string[]} defaultStyles The styles of the first and the following links in
 *   older rich text content
 * @returns {Element} The content container
 */
function buildContent(cells, defaultStyles) {
  const content = createElement('div', 'hero-content');
  let title;
  let description;
  const links = [];

  cells.forEach((cell) => {
    const kind = cellKind(cell);
    if (kind === 'title' && !title) {
      title = createTitle(cell);
    } else if (kind === 'links') {
      const cellLinks = [...cell.querySelectorAll('a[href]')]
        .map((a) => toCta(a, getLinkStyle(a, cell)));
      if (cellLinks.length === 1) moveInstrumentation(cell, cellLinks[0]);
      links.push(...cellLinks);
    } else if (kind === 'description' || kind === 'title') {
      if (!description) {
        description = createElement('div', 'hero-description');
        moveInstrumentation(cell, description);
      }
      description.append(...cell.childNodes);
    }
  });

  // older content: the heading and the buttons are part of the rich text
  if (description && !title) {
    const heading = description.querySelector(`:scope > :is(${HEADING})`);
    if (heading) {
      heading.classList.add('hero-title');
      title = heading;
    }
  }
  if (description && !links.length) {
    // older content: a link on its own (bare, or alone in a paragraph) is a CTA
    const defaultStyle = (i) => defaultStyles[Math.min(i, defaultStyles.length - 1)];
    [...description.children].filter((el) => el.matches('a[href]') || isLinksOnly(el))
      .forEach((el) => {
        const found = el.matches('a') ? [el] : [...el.querySelectorAll('a[href]')];
        found.forEach((a) => links.push(toCta(a, defaultStyle(links.length))));
        if (!el.matches('a')) el.remove();
      });
  }

  if (title) content.append(title);
  if (description) content.append(description);
  if (links.length) {
    const ctas = createElement('div', 'hero-ctas');
    ctas.append(...links);
    content.append(ctas);
  }
  return content;
}

/**
 * Wraps a picture in the media container (background or image column).
 * @param {Element} picture The picture element
 * @returns {Element}
 */
function createMedia(picture) {
  const media = createElement('div', 'hero-media');
  media.append(picture);
  return media;
}

/** The per tab theme options, rendered as text values in the tab's label cell. */
const TAB_THEME = /^(title-(plum|red|deep-plum|black)|text-(black|plum|charcoal)|bg-(grey|sand|blush|white|plum))$/;

/**
 * Reads a Hero Tab item row. Cells: the "label" group (tab label, background image and the
 * tab theme options) | the "text" group (description, title) | the "ctas" group.
 * Tabs authored before the label group existed have the cells label | image | text | ctas.
 * @param {Element} row The item row
 */
function parseTab(row) {
  const cells = [...row.children];
  const [first] = cells;
  const themes = [];
  let picture;
  let labelCell = null;

  // the first cell is the label group unless it holds the tab content (a heading or links)
  if (cells.length > 2 && !first.querySelector(`${HEADING}, a[href]`)) {
    labelCell = first;
    [...labelCell.querySelectorAll('p')].forEach((p) => {
      const value = p.textContent.trim();
      if (TAB_THEME.test(value)) {
        themes.push(value);
        p.remove();
      }
    });
    picture = labelCell.querySelector('picture');
    picture?.closest('p')?.remove();
    picture?.remove();
  }

  // older tabs: the background image is a cell of its own
  const imageCell = cells.find((cell) => cell !== labelCell && cellKind(cell) === 'image');
  picture = picture || imageCell?.querySelector('picture');

  return {
    row,
    label: labelCell?.textContent.trim(),
    labelCell,
    picture,
    themes,
    contentCells: cells.filter((cell) => cell !== imageCell && cell !== labelCell),
  };
}

/**
 * Builds the tabbed hero: a stage with background(s) and tab panels, followed by a tab list.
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
      panelEls[i].hidden = !selected;
    });
    if (focus) buttons[index].focus();
  };

  tabs.forEach((tab, index) => {
    const panel = createElement('div', 'hero-panel');
    moveInstrumentation(tab.row, panel);
    panel.classList.add(...tab.themes);
    panel.id = `${idPrefix}-panel-${index + 1}`;
    panel.setAttribute('role', 'tabpanel');

    if (perTabBackground) {
      // a tab without its own image falls back to the hero image (or the first tab image)
      const picture = tab.picture || fallbackPicture?.cloneNode(true);
      if (picture) panel.append(createMedia(picture));
    }
    const content = buildContent(tab.contentCells, getDefaultCtaStyles(block));
    panel.append(content);
    panels.append(panel);
    panelEls.push(panel);

    const button = createElement('button', 'hero-tab');
    button.type = 'button';
    button.id = `${idPrefix}-tab-${index + 1}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    button.textContent = tab.label
      || content.querySelector('.hero-title')?.textContent.trim()
      || `Tab ${index + 1}`;
    moveInstrumentation(tab.labelCell, button);
    panel.setAttribute('aria-labelledby', button.id);
    button.addEventListener('click', () => activate(index));
    tablist.append(button);
    buttons.push(button);
  });

  tablist.addEventListener('keydown', (e) => {
    const current = buttons.indexOf(document.activeElement);
    if (current < 0) return;
    const last = buttons.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    activate(next, true);
  });

  // show the tab an author selects in the Universal Editor
  block.addEventListener('aue:ui-select', (e) => {
    if (!e.detail?.selected) return;
    const target = block.querySelector(`[data-aue-resource="${e.detail.resource}"]`) || e.target;
    const panel = target?.closest?.('.hero-panel');
    const index = panel ? panelEls.indexOf(panel) : buttons.indexOf(target?.closest?.('.hero-tab'));
    if (index >= 0) activate(index);
  });

  inner.append(panels);
  block.replaceChildren(stage, tablist);
  activate(0);
}

/**
 * Lets a full width hero span the viewport without causing a horizontal scrollbar.
 * @param {Element} block The block element
 */
function setScrollbarWidth(block) {
  const update = () => {
    const width = window.innerWidth - document.documentElement.clientWidth;
    block.style.setProperty('--hero-scrollbar-width', `${Math.max(width, 0)}px`);
  };
  update();
  window.addEventListener('resize', update);
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const isTabs = block.classList.contains('with-tabs');
  const isNoImage = block.classList.contains('no-image');

  let picture;
  const contentCells = [];
  const tabRows = [];

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length > 1 || row.dataset.aueModel === 'hero-tab') {
      tabRows.push(row);
      return;
    }
    const [cell] = cells;
    if (!cell) return;
    if (cellKind(cell) === 'image') {
      picture = picture || cell.querySelector('picture');
      return;
    }
    contentCells.push(cell);
  });

  if (block.classList.contains('full-width')) setScrollbarWidth(block);

  const stage = createElement('div', 'hero-stage');
  const inner = createElement('div', 'hero-inner');
  stage.append(inner);

  if (isTabs && tabRows.length) {
    buildTabs(block, stage, inner, tabRows, picture);
    return;
  }

  if (picture && !isNoImage) stage.prepend(createMedia(picture));
  else block.classList.add('hero-no-media');
  inner.append(buildContent(contentCells, getDefaultCtaStyles(block)));
  block.replaceChildren(stage);
}
