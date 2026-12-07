export default function decorate(block) {
  // Read the endpoint authored in Universal Editor
  const apiEndpoint = block.textContent.trim();

  // Make it available to the header implementation
  block.dataset.apiEndpoint = apiEndpoint;
}