export default function decorate(block) {
  const apiEndpoint = block.textContent.trim();
  block.dataset.apiEndpoint = apiEndpoint;
  block.setAttribute('aria-hidden', 'true');
}
