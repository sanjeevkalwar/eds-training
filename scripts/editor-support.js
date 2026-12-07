import { decorateRichtext } from './ue.js';
import { decorateSpacers } from './scripts.js';

// Refresh from AEM after a saved authoring operation, rather than injecting HTML
// patches into decorated blocks. The editor shell and saved content stay intact.
[
  'aue:content-patch',
  'aue:content-update',
  'aue:content-add',
  'aue:content-move',
  'aue:content-remove',
  'aue:content-copy',
].forEach((type) => document.addEventListener(type, (event) => {
  event.stopPropagation();
  window.location.reload();
}, { capture: true }));

/**
 * Spacers are not blocks: scripts.js (decorateSpacers) turns every Spacer component into a
 * plain div while the page is decorated. The editor can add or re-render a spacer before the
 * page reloads, so any spacer component that shows up later is converted the same way. The
 * Universal Editor attributes are kept, so the spacer stays selectable.
 */
function convertSpacers() {
  const main = document.querySelector('main');
  if (main) decorateSpacers(main);
}

decorateRichtext();
convertSpacers();

const observer = new MutationObserver(() => {
  decorateRichtext();
  convertSpacers();
});
observer.observe(document, {
  childList: true,
  attributes: true,
  attributeFilter: ['data-richtext-prop'],
  subtree: true,
});
