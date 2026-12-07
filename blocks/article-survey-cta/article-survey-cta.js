export default function decorate(block) {
  const heading = block.querySelector('h1, h2, h3, h4, h5, h6');
  const description = block.querySelector('p');
  const link = block.querySelector('a[href]');

  if (heading) heading.classList.add('article-survey-cta-heading');
  if (description) description.classList.add('article-survey-cta-description');
  if (link) link.classList.add('article-survey-cta-button');
}
