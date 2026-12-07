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
  const list = document.createElement('ul');
  list.className = 'disclosure-links-list';

  block.querySelectorAll('a[href]').forEach((link) => {
    const item = document.createElement('li');
    item.className = 'disclosure-links-item';
    const source = fieldSource(link, block);
    moveInstrumentation(source, item);
    item.append(link);
    list.append(item);
  });

  block.replaceChildren(...(list.children.length ? [list] : []));
}
