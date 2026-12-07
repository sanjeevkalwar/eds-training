/* eslint-env node */
/* eslint-disable class-methods-use-this, no-restricted-syntax */

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<html><head></head><body></body></html>', {
  url: 'https://main--eds-training--sanjeevkalwar.aem.page/',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.MutationObserver = dom.window.MutationObserver;
globalThis.DOMParser = dom.window.DOMParser;
const {
  setupAuthoringCodeBase, moveInstrumentation, decorateAuthoringSections,
  decorateSectionMetadata, decorateRichtext, decorateSpacers,
} = await import('../scripts/ue.js');
const { decorateBlocks } = await import('../scripts/aem.js');
const { default: decorateCards } = await import('../blocks/cards/cards.js');
const { default: decorateColumns } = await import('../blocks/columns/columns.js');
const { default: decorateCarousel } = await import('../blocks/carousel/carousel.js');
const { default: decorateWinners } = await import('../blocks/list-dynamic-artwork/list-dynamic-artwork.js');
const { default: decorateDog } = await import('../blocks/dynamic-dog-image/dynamic-dog-image.js');
const { default: decorateStyledText } = await import('../blocks/styled-text/styled-text.js');
const { default: decorateAccordion } = await import('../blocks/accordion/accordion.js');
const { default: decorateDisclosureLinks } = await import('../blocks/disclosure-links/disclosure-links.js');
const { default: decorateDisclosureSection } = await import('../blocks/disclosure-section/disclosure-section.js');
const { default: decorateStateTabs } = await import('../blocks/state-tabs/state-tabs.js');
const { default: decorateTabs } = await import('../blocks/tabs/tabs.js');
const { default: decorateArticleCta } = await import('../blocks/article-cta-card/article-cta-card.js');
const { default: decorateArticleHeader } = await import('../blocks/article-header/article-header.js');
const { default: decorateRelatedLinks } = await import('../blocks/article-related-links/article-related-links.js');
const { default: decorateSurveyCta } = await import('../blocks/article-survey-cta/article-survey-cta.js');
const { default: decorateNavigationConfig } = await import('../blocks/header-navigation-config/header-navigation-config.js');

function element(html) {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container.firstElementChild;
}

test('compiled configuration resolves models, filters, and insertable blocks', async () => {
  const load = async (name) => JSON.parse(await readFile(new URL(`../${name}.json`, import.meta.url)));
  const definition = await load('component-definition');
  const models = await load('component-models');
  const filters = await load('component-filters');
  const components = definition.groups.flatMap((group) => group.components);
  const ids = new Set(components.map(({ id }) => id));
  assert.equal(ids.size, components.length);
  assert.equal(new Set(models.map(({ id }) => id)).size, models.length);
  assert.equal(new Set(filters.map(({ id }) => id)).size, filters.length);
  components.forEach(({ plugins }) => {
    const { template } = plugins.xwalk.page;
    if (template.model) assert.ok(models.some(({ id }) => id === template.model));
    if (template.filter) assert.ok(filters.some(({ id }) => id === template.filter));
  });
  filters.forEach(({ components: allowed = [] }) => allowed.forEach((id) => {
    // Column is a structural child provided by AEM's built-in columns component.
    assert.ok(ids.has(id) || id === 'column', `Unknown filtered component: ${id}`);
  }));
  const section = filters.find(({ id }) => id === 'section');
  assert.equal(new Set(section.components).size, section.components.length);
  ['hero', 'cards', 'columns', 'fragment', 'carousel', 'dynamic-dog-image', 'list-dynamic-artwork']
    .forEach((id) => assert.ok(section.components.includes(id)));
  assert.ok(section.components.includes('styled-text'));
  [
    'disclosure-links',
    'disclosure-section',
    'state-tabs',
    'spacer',
    'tabs',
    'article-cta-card',
    'article-header',
    'article-related-links',
    'article-survey-cta',
    'header-navigation-config',
  ].forEach((id) => assert.ok(section.components.includes(id), `Missing section component: ${id}`));
});

test('Styled Text is additive and leaves OOTB Text unchanged', async () => {
  const definition = JSON.parse(await readFile(
    new URL('../component-definition.json', import.meta.url),
  ));
  const models = JSON.parse(await readFile(
    new URL('../component-models.json', import.meta.url),
  ));
  const components = definition.groups.flatMap(({ components: group }) => group);
  const text = components.find(({ id }) => id === 'text');
  const styledText = components.find(({ id }) => id === 'styled-text');
  const model = models.find(({ id }) => id === 'styled-text');
  const filters = JSON.parse(await readFile(
    new URL('../component-filters.json', import.meta.url),
  ));
  const rteFilter = filters.find(({ id }) => id === 'styled-text-rte');

  assert.equal(text.model, undefined);
  assert.equal(text.filter, undefined);
  assert.deepEqual(text.plugins.xwalk.page.template, {});
  assert.equal(styledText.title, 'Styled Text');
  assert.equal(styledText.filter, 'styled-text-rte');
  assert.equal(styledText.plugins.xwalk.page.template['key-value'], true);
  assert.equal(models.some(({ id }) => id === 'text'), false);

  const fields = new Map(model.fields.map((field) => [field.name, field]));
  assert.deepEqual([...fields.keys()], [
    'content',
    'fontFamily',
    'fontSize',
    'fontWeight',
    'textColor',
    'textAlign',
    'backgroundColor',
  ]);
  assert.equal(fields.get('content').component, 'richtext');
  assert.equal(fields.has('lineHeight'), false);
  assert.equal(fields.has('letterSpacing'), false);
  assert.equal(fields.has('surfaceVariant'), false);
  assert.deepEqual(
    fields.get('backgroundColor').options.map(({ value }) => value),
    ['', 'white', 'light-beige', 'beige', 'light-grey', 'plum', 'red'],
  );
  assert.deepEqual(fields.get('fontFamily').options.map(({ name }) => name), [
    'Default / Inherit',
    'Body font',
    'Heading font',
  ]);
  assert.deepEqual(fields.get('textColor').options.map(({ value }) => value), [
    '',
    'text',
    'dark',
    'red',
    'plum',
  ]);
  const rteItems = Object.values(rteFilter.rte.toolbar).flat();
  ['bold', 'italic', 'underline', 'ordered_list', 'bullet_list', 'link', 'unlink',
    'image', 'table', 'paragraph', 'h1', 'classes']
    .forEach((action) => assert.ok(rteItems.includes(action), `Missing RTE action: ${action}`));
  assert.deepEqual(rteFilter.rte.actions.classes.options.map(({ value }) => value), [
    'styled-text-inline-color-text',
    'styled-text-inline-color-dark',
    'styled-text-inline-color-red',
    'styled-text-inline-color-plum',
  ]);
});

test('AEM author loads code from the EDS origin, while same-origin base paths stay intact', () => {
  window.hlx.codeBasePath = '/existing';
  setupAuthoringCodeBase(`${window.location.origin}/scripts/scripts.js`);
  assert.equal(window.hlx.codeBasePath, '/existing');
  setupAuthoringCodeBase('https://code.example/scripts/scripts.js');
  assert.equal(window.hlx.codeBasePath, 'https://code.example');
  setupAuthoringCodeBase('https://code.example/site/scripts/scripts.js');
  assert.equal(window.hlx.codeBasePath, 'https://code.example/site');
  window.hlx.codeBasePath = '';
});

test('AEM default-content divs and section metadata are not decorated as blocks', () => {
  const main = element(`<main data-aue-resource="urn:page">
    <div data-aue-resource="urn:section">
      <div data-aue-resource="urn:text"><p>Default text</p></div>
      <h2>Title</h2>
      <div class="cards"><div><div><p>Card</p></div></div></div>
      <div class="section-metadata">
        <div><div>style</div><div>highlight</div></div>
        <div><div>name</div><div>Featured</div></div>
      </div>
    </div>
  </main>`);
  decorateAuthoringSections(main);
  decorateSectionMetadata(main);
  decorateBlocks(main);
  const section = main.firstElementChild;
  assert.equal(section.dataset.aueResource, 'urn:section');
  assert.equal(section.dataset.name, 'Featured');
  assert.ok(section.classList.contains('highlight'));
  assert.equal(main.querySelectorAll('.block').length, 1);
  assert.equal(main.querySelector('.block').dataset.blockName, 'cards');
  assert.equal(main.querySelector('.default-content-wrapper').children.length, 2);
  assert.equal(main.querySelector('[data-aue-resource="urn:text"]').dataset.blockStatus, undefined);
  decorateAuthoringSections(main);
  assert.equal(section.children.length, 2);
});

test('richtext paragraphs are grouped by resource and property without losing content', () => {
  const main = element(`<main>
    <p data-richtext-resource="urn:one" data-richtext-prop="text" data-richtext-label="Text">First</p>
    <p data-richtext-resource="urn:one" data-richtext-prop="text">Second</p>
    <p data-richtext-resource="urn:two" data-richtext-prop="text">Third</p>
  </main>`);
  decorateRichtext(main);
  assert.equal(main.children.length, 2);
  assert.equal(main.firstElementChild.dataset.aueResource, 'urn:one');
  assert.equal(main.firstElementChild.dataset.aueType, 'richtext');
  assert.equal(main.firstElementChild.dataset.aueLabel, 'Text');
  assert.equal(main.firstElementChild.children.length, 2);
  assert.equal(main.lastElementChild.dataset.aueResource, 'urn:two');
  decorateRichtext(main);
  assert.equal(main.children.length, 2);
  assert.equal(main.querySelectorAll('[data-richtext-prop]').length, 0);
});

test('cards retain row, image, and richtext instrumentation after decoration', () => {
  const cards = element(`<div class="cards" data-aue-resource="urn:cards">
    <div data-aue-resource="urn:card" data-aue-model="card">
      <div><picture><img src="/media.png" alt="Example" data-aue-prop="image" data-aue-type="media"></picture></div>
      <div><p data-richtext-resource="urn:card" data-richtext-prop="text">Card body</p></div>
    </div>
  </div>`);
  decorateRichtext(cards);
  decorateCards(cards);
  assert.equal(cards.dataset.aueResource, 'urn:cards');
  assert.equal(cards.querySelector('li').dataset.aueResource, 'urn:card');
  assert.equal(cards.querySelector('li').dataset.aueModel, 'card');
  assert.equal(cards.querySelector('img').dataset.aueProp, 'image');
  assert.equal(cards.querySelector('img').alt, 'Example');
  assert.equal(cards.querySelector('[data-aue-type="richtext"]').textContent, 'Card body');
  assert.equal(cards.querySelectorAll('.cards-card-image').length, 1);
  assert.equal(cards.querySelectorAll('.cards-card-body').length, 1);
  const source = element('<div data-aue-label="" title="Keep"></div>');
  const target = document.createElement('h2');
  moveInstrumentation(source, target);
  assert.ok(target.hasAttribute('data-aue-label'));
  assert.equal(source.title, 'Keep');
});

test('empty authored columns and carousels do not throw', async () => {
  decorateColumns(element('<div class="columns"></div>'));
  await decorateCarousel(element('<div class="carousel"></div>'));
});

test('carousel slides remain selectable and selection activates the authored slide', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ status: 404 }));
  globalThis.IntersectionObserver = class {
    observe() {}
  };
  const carousel = element(`<div class="carousel" data-aue-resource="urn:carousel">
    <div data-aue-resource="urn:slide-one"><div></div><div><h2 id="one">One</h2></div></div>
    <div data-aue-resource="urn:slide-two"><div></div><div><h2 id="two">Two</h2><a href="/">Link</a></div></div>
  </div>`);
  await decorateCarousel(carousel);
  const slides = carousel.querySelectorAll('.carousel-slide');
  assert.equal(slides[0].dataset.aueResource, 'urn:slide-one');
  assert.equal(slides[1].dataset.aueResource, 'urn:slide-two');
  assert.equal(carousel.dataset.activeSlide, '0');
  const scroller = carousel.querySelector('.carousel-slides');
  scroller.scrollTo = t.mock.fn();
  slides[1].dispatchEvent(new window.CustomEvent('aue:ui-select', { bubbles: true }));
  assert.equal(carousel.dataset.activeSlide, '1');
  assert.equal(slides[1].getAttribute('aria-hidden'), 'false');
  assert.equal(slides[0].getAttribute('aria-hidden'), 'true');
  assert.equal(scroller.scrollTo.mock.callCount(), 1);
});

test('Nobel key/value model honors per-block dropdown values and legacy Count rows', async (t) => {
  const { definitions } = JSON.parse(await readFile(
    new URL('../blocks/list-dynamic-artwork/_list-dynamic-artwork.json', import.meta.url),
  ));
  assert.equal(definitions[0].plugins.xwalk.page.template['key-value'], true);
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url) => {
    const limit = Number(new URL(url).searchParams.get('limit'));
    return {
      ok: true,
      json: async () => ({
        laureates: Array.from({ length: limit }, (_, index) => ({
          id: String(index + 1),
          knownName: { en: `Winner ${index + 1}` },
          nobelPrizes: [{ category: { en: 'Physics' }, awardYear: '2024' }],
        })),
      }),
    };
  });
  for (const limit of [0, 3, 20]) {
    const block = element(`<div class="list-dynamic-artwork" data-aue-resource="urn:winners-${limit}">
      <div><div>limit</div><div><p>${limit}</p></div></div>
    </div>`);
    // eslint-disable-next-line no-await-in-loop
    await decorateWinners(block);
    assert.equal(block.querySelectorAll('.laureates > li').length, limit);
    assert.equal(block.dataset.aueResource, `urn:winners-${limit}`);
    if (limit === 0) assert.equal(fetchMock.mock.callCount(), 0);
  }
  const legacy = element('<div><div><div>Count</div><div>1</div></div></div>');
  await decorateWinners(legacy);
  assert.equal(legacy.querySelectorAll('.laureates > li').length, 1);
  t.mock.method(console, 'error', () => {});
  const invalid = element('<div><div><div>Limit</div><div>21</div></div></div>');
  const calls = fetchMock.mock.callCount();
  await decorateWinners(invalid);
  assert.match(invalid.querySelector('[role="status"]').textContent, /Invalid Limit/);
  assert.equal(fetchMock.mock.callCount(), calls);
});

test('dynamic dog heading stays editable after its authored row is replaced', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  t.mock.method(console, 'error', () => {});
  const block = element(`<div class="dynamic-dog-image" data-aue-resource="urn:dog">
    <div><div data-aue-prop="heading" data-aue-type="text">My dog</div></div>
  </div>`);
  await decorateDog(block);
  assert.equal(block.querySelector('h2').textContent, 'My dog');
  assert.equal(block.querySelector('h2').dataset.aueProp, 'heading');
  assert.equal(block.dataset.aueResource, 'urn:dog');
});

test('styled text preserves richtext and applies independent token-based options', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const block = element(`<div class="styled-text" data-aue-resource="urn:styled">
    <div><div>content</div><div data-aue-prop="content" data-aue-type="richtext">
      <p data-richtext-resource="urn:styled" data-richtext-prop="content">
        A <strong>formatted</strong> paragraph with a
        <span class="styled-text-inline-color-red">red phrase</span>.
      </p>
    </div></div>
    <div><div>fontFamily</div><div>heading</div></div>
    <div><div>fontSize</div><div>heading-l</div></div>
    <div><div>fontWeight</div><div>500</div></div>
    <div><div>textColor</div><div>dark</div></div>
    <div><div>textAlign</div><div>center</div></div>
    <div><div>backgroundColor</div><div>light-beige</div></div>
  </div>`);

  decorateStyledText(block);

  assert.equal(block.children.length, 1);
  assert.ok(block.classList.contains('styled-text-font-family-heading'));
  assert.ok(block.classList.contains('styled-text-font-size-heading-l'));
  assert.ok(block.classList.contains('styled-text-font-weight-700'));
  assert.ok(block.classList.contains('styled-text-text-color-dark'));
  assert.ok(block.classList.contains('styled-text-text-align-center'));
  assert.ok(block.classList.contains('styled-text-background-color-light-beige'));
  assert.equal(block.querySelector('strong').textContent, 'formatted');
  assert.equal(
    block.querySelector('.styled-text-inline-color-red').textContent,
    'red phrase',
  );
  assert.equal(block.querySelector('[data-aue-type="richtext"]').dataset.aueProp, 'content');
  assert.equal(warn.mock.callCount(), 1);
});

test('styled text defaults safely and ignores invalid values', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const block = element(`<div class="styled-text">
    <div><div>content</div><div><p>Default text</p></div></div>
    <div><div>fontFamily</div><div>unknown-font</div></div>
    <div><div>fontWeight</div><div>900</div></div>
    <div><div>textColor</div><div>dangerous</div></div>
    <div><div>backgroundColor</div><div>unsupported</div></div>
  </div>`);

  decorateStyledText(block);

  assert.equal(block.querySelector('.styled-text-content').textContent, 'Default text');
  assert.equal(block.classList.length, 1);
  assert.equal(warn.mock.callCount(), 4);
});

test('styled text instances keep independent configurations', () => {
  const first = element(`<div class="styled-text">
    <div><div>content</div><div><p>First</p></div></div>
    <div><div>fontFamily</div><div>body</div></div>
    <div><div>textColor</div><div>red</div></div>
  </div>`);
  const second = element(`<div class="styled-text">
    <div><div>content</div><div><p>Second</p></div></div>
    <div><div>fontFamily</div><div>heading</div></div>
    <div><div>textColor</div><div>dark</div></div>
  </div>`);

  decorateStyledText(first);
  decorateStyledText(second);

  assert.ok(first.classList.contains('styled-text-font-family-body'));
  assert.ok(first.classList.contains('styled-text-text-color-red'));
  assert.equal(first.classList.contains('styled-text-font-family-heading'), false);
  assert.ok(second.classList.contains('styled-text-font-family-heading'));
  assert.ok(second.classList.contains('styled-text-text-color-dark'));
  assert.equal(second.classList.contains('styled-text-text-color-red'), false);
});

test('styled text normalizes spaced and underscored setting names', () => {
  const keys = [
    'Font Family',
    'font_family',
    'fontFamily',
    'font-family',
    '  Font___---Family  ',
  ];
  keys.forEach((key) => {
    const block = element(`<div class="styled-text">
      <div><div>content</div><div><p>Normalized text</p></div></div>
      <div><div>${key}</div><div>heading</div></div>
    </div>`);
    decorateStyledText(block);
    assert.ok(block.classList.contains('styled-text-font-family-heading'), key);
  });
});

test('spacer converts to an editable plain spacer with desktop and mobile sizes', () => {
  const main = element(`<main>
    <div class="spacer height-80 mobile-24" data-aue-resource="urn:spacer"></div>
  </main>`);
  decorateSpacers(main);
  const spacer = main.firstElementChild;
  assert.equal(spacer.hasAttribute('data-spacer'), true);
  assert.equal(spacer.classList.contains('spacer'), false);
  assert.equal(spacer.dataset.aueResource, 'urn:spacer');
  assert.equal(spacer.style.getPropertyValue('--spacer-height'), '80px');
  assert.equal(spacer.style.getPropertyValue('--spacer-mobile'), '24px');
  assert.equal(spacer.getAttribute('aria-hidden'), 'true');
});

test('disclosure links renders authored links without losing instrumentation', () => {
  const block = element(`<div class="disclosure-links" data-aue-resource="urn:block">
    <div><div data-aue-resource="urn:link-1"><a href="/one">One</a></div></div>
    <div><div data-aue-resource="urn:link-2"><a href="/two">Two</a></div></div>
  </div>`);
  decorateDisclosureLinks(block);
  assert.equal(block.dataset.aueResource, 'urn:block');
  assert.equal(block.querySelectorAll('ul > li').length, 2);
  assert.equal(block.querySelector('li').dataset.aueResource, 'urn:link-1');
  assert.equal(block.querySelectorAll('a[href="/one"]').length, 1);
});

test('disclosure section moves authored instrumentation into semantic content', () => {
  const block = element(`<div class="disclosure-section">
    <div><div data-aue-prop="sectionHeading">State disclosure</div></div>
    <div><div data-aue-prop="sectionDescription"><p>Details</p></div></div>
  </div>`);
  decorateDisclosureSection(block);
  assert.equal(block.querySelector('h2').textContent, 'State disclosure');
  assert.equal(block.querySelector('h2').dataset.aueProp, 'sectionHeading');
  assert.equal(block.querySelector('.disclosure-section-description').dataset.aueProp, 'sectionDescription');
  assert.equal(block.querySelector('p').textContent, 'Details');
});

test('state tabs parse paired rows, preserve content, and switch accessibly', () => {
  const block = element(`<div class="state-tabs">
    <div><div data-aue-prop="tab1Label">All states</div></div>
    <div><div data-aue-prop="tab1Content"><p>General terms</p></div></div>
    <div><div data-aue-prop="tab2Label">New York</div></div>
    <div><div data-aue-prop="tab2Content"><p>New York terms</p></div></div>
  </div>`);
  decorateStateTabs(block);
  const buttons = block.querySelectorAll('[role="tab"]');
  const panels = block.querySelectorAll('[role="tabpanel"]');
  assert.equal(buttons.length, 2);
  assert.equal(buttons[0].dataset.aueProp, 'tab1Label');
  assert.equal(panels[0].dataset.aueProp, 'tab1Content');
  assert.equal(panels[0].hidden, false);
  buttons[1].click();
  assert.equal(buttons[1].getAttribute('aria-selected'), 'true');
  assert.equal(panels[1].hidden, false);
  assert.equal(panels[0].hidden, true);
});

test('accordion preserves instrumentation and toggles an answer', () => {
  const block = element(`<div class="accordion">
    <div>
      <div data-aue-prop="question">Question</div>
      <div data-aue-prop="answer"><p>Answer</p></div>
    </div>
  </div>`);
  decorateAccordion(block);
  const button = block.querySelector('button');
  const answer = block.querySelector('.accordion-answer');
  assert.equal(button.dataset.aueProp, 'question');
  assert.equal(answer.dataset.aueProp, 'answer');
  assert.equal(answer.hidden, true);
  button.click();
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(answer.hidden, false);
});

test('tabs preserve tab labels, content, and selected-panel state', () => {
  const block = element(`<div class="tabs">
    <div>
      <div data-aue-prop="title"><p>First</p></div>
      <div data-aue-prop="content"><h2>One</h2><p>First body</p></div>
    </div>
    <div>
      <div data-aue-prop="title"><p>Second</p></div>
      <div data-aue-prop="content"><h2>Two</h2><p>Second body</p></div>
    </div>
  </div>`);
  decorateTabs(block);
  const buttons = block.querySelectorAll('.tabs-tab');
  const panels = block.querySelectorAll('.tabs-panel');
  assert.equal(buttons.length, 2);
  assert.equal(buttons[0].dataset.aueProp, 'title');
  assert.equal(panels[1].dataset.aueResource, undefined);
  assert.equal(panels[0].getAttribute('aria-hidden'), 'false');
  buttons[1].click();
  assert.equal(panels[1].getAttribute('aria-hidden'), 'false');
  assert.equal(buttons[1].getAttribute('aria-selected'), 'true');
});

test('article CTA card retains semantic text, image, and CTA target', async () => {
  const block = element(`<div class="article-cta-card" data-aue-resource="urn:article-cta">
    <div><div data-aue-prop="icon"><picture><img src="/icon.svg" alt="Idea"></picture></div></div>
    <div><div data-aue-prop="contentText"><p>Helpful content</p></div></div>
    <div><div data-aue-prop="contentCta"><a href="/learn">Learn more</a></div></div>
  </div>`);
  decorateArticleCta(block);
  assert.equal(block.dataset.aueResource, 'urn:article-cta');
  assert.equal(block.querySelector('.article-cta-card-text').textContent, 'Helpful content');
  assert.equal(block.querySelector('.article-cta-card-button').getAttribute('href'), '/learn');
  assert.equal(block.querySelector('.article-cta-card-button').target, '');
  assert.equal(block.querySelector('img').loading, 'lazy');
});

test('article header supports full and title-only variants without Font Awesome', () => {
  document.title = 'Article title';
  const full = element(`<div class="article-header" data-aue-resource="urn:header">
    <div data-aue-prop="heading"><h1>Article heading</h1></div>
    <div data-aue-prop="publicationDate"><p>Published today</p></div>
    <div><p>full</p></div>
  </div>`);
  decorateArticleHeader(full);
  assert.equal(full.dataset.aueResource, 'urn:header');
  assert.equal(full.querySelectorAll('h1').length, 1);
  assert.equal(full.querySelector('h1').dataset.aueProp, 'heading');
  assert.equal(full.querySelector('.article-header-date').dataset.aueProp, 'publicationDate');
  assert.equal(full.querySelectorAll('.share-icon').length, 4);
  assert.equal(full.querySelector('.share-icon').textContent.trim().length > 0, true);

  const titleOnly = element(`<div class="article-header">
    <div><h1>Title only</h1></div>
    <div><p>Published today</p></div>
    <div><p>title-only</p></div>
  </div>`);
  decorateArticleHeader(titleOnly);
  assert.equal(titleOnly.querySelector('.article-header-date'), null);
  assert.equal(titleOnly.querySelector('.article-header-share'), null);
});

test('survey CTA decorates native authored semantic content', () => {
  const block = element(`<div class="article-survey-cta">
    <div><div><h5>Helpful?</h5></div></div>
    <div><div><p>Tell us what you think.</p></div></div>
    <div><div><a href="/survey">Take survey</a></div></div>
  </div>`);
  decorateSurveyCta(block);
  assert.equal(block.querySelector('.article-survey-cta-heading').textContent, 'Helpful?');
  assert.equal(block.querySelector('.article-survey-cta-description').textContent, 'Tell us what you think.');
  assert.equal(block.querySelector('.article-survey-cta-button').getAttribute('href'), '/survey');
});

test('related links render metadata and safe fallbacks', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    text: async () => '<title>Related article</title><meta name="description" content="Summary">',
  }));
  const block = element(`<div class="article-related-links" data-aue-resource="urn:related">
    <div><div data-aue-prop="heading">Read more</div></div>
    <div><div data-aue-prop="link1"><a href="/related-one">Related one</a></div></div>
  </div>`);
  await decorateRelatedLinks(block);
  assert.equal(block.dataset.aueResource, 'urn:related');
  assert.equal(block.querySelector('h2').dataset.aueProp, 'heading');
  assert.equal(block.querySelector('h2').textContent, 'Read more');
  assert.equal(block.querySelector('.article-related-links-card h3').textContent, 'Related article');
  assert.equal(block.querySelector('.article-related-links-card p').textContent, 'Summary');
  assert.equal(
    block.querySelector('.article-related-links-card-link').getAttribute('href'),
    'https://main--eds-training--sanjeevkalwar.aem.page/related-one',
  );
});

test('related links skip unsafe, malformed, and cross-origin references', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch');
  const block = element(`<div class="article-related-links">
    <div><div>Read more</div></div>
    <div><div><a href="javascript:alert(1)">Unsafe</a></div></div>
    <div><div><a href="https://other.example/article">External</a></div></div>
    <div><div><a href="http://[">Malformed</a></div></div>
  </div>`);
  await decorateRelatedLinks(block);
  assert.equal(block.querySelectorAll('.article-related-links-card').length, 0);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('header navigation configuration exposes a configured HTTPS endpoint', () => {
  const block = element('<div class="header-navigation-config">https://api.example.com/menu</div>');
  decorateNavigationConfig(block);
  assert.equal(block.dataset.apiEndpoint, 'https://api.example.com/menu');
  assert.equal(block.getAttribute('aria-hidden'), 'true');
});

test('saved editor operations refresh before the CORS library can patch decorated markup', async () => {
  const realWindow = globalThis.window;
  let reloads = 0;
  globalThis.window = { location: { reload: () => { reloads += 1; } } };
  try {
    await import('../scripts/editor-support.js');
    const block = element('<div data-aue-resource="urn:editable"></div>');
    document.body.append(block);
    let fallbackCalls = 0;
    const fallback = () => { fallbackCalls += 1; };
    document.body.addEventListener('aue:content-patch', fallback);
    ['patch', 'update', 'add', 'move', 'remove', 'copy'].forEach((operation) => {
      block.dispatchEvent(new realWindow.CustomEvent(`aue:content-${operation}`, { bubbles: true }));
    });
    assert.equal(reloads, 6);
    assert.equal(fallbackCalls, 0);
    document.body.removeEventListener('aue:content-patch', fallback);
    block.remove();
  } finally {
    globalThis.window = realWindow;
  }
});
