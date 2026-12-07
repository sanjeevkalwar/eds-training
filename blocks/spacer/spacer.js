/**
 * Spacer: empty vertical space. scripts.js (decorateSpacers) normally turns every Spacer into a
 * plain div before blocks are decorated, styled in styles.css; this block code is only a
 * fallback for a spacer that is still decorated as a block. The height comes from the block
 * options (see spacer.css).
 * @param {Element} block The block element
 */
export default function decorate(block) {
  block.setAttribute('aria-hidden', 'true');
}
