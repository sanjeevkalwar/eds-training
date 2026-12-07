import { moveInstrumentation } from '../../scripts/ue.js';

function fieldSource(element, block) {
  let source = element;
  while (source && source !== block) {
    if ([...source.attributes].some(({ name }) => (
      name.startsWith('data-aue-') || name.startsWith('data-richtext-')
    ))) return source;
    source = source.parentElement;
  }
  return null;
}

export default function decorate(block) {
  const picture = block.querySelector('picture, img');
  const image = picture?.matches('img') ? picture : picture?.querySelector('img');
  const link = block.querySelector('a[href]');
  const text = [...block.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
    .filter((element) => !element.contains(link));

  const wrapper = document.createElement('div');
  wrapper.className = 'article-cta-card-wrapper';
  if (picture) {
    const icon = document.createElement('div');
    icon.className = 'article-cta-card-icon';
    moveInstrumentation(fieldSource(picture, block), icon);
    picture.classList.add('article-cta-card-image');
    if (image) image.loading = 'lazy';
    icon.append(picture);
    wrapper.append(icon);
  }

  const content = document.createElement('div');
  content.className = 'article-cta-card-content';
  text.forEach((element) => {
    element.classList.add('article-cta-card-text');
    content.append(element);
  });
  if (link) {
    link.classList.add('article-cta-card-button');
    const source = fieldSource(link, block);
    if (source !== link) moveInstrumentation(source, link);
    content.append(link);
  }
  wrapper.append(content);
  block.replaceChildren(wrapper);
}
