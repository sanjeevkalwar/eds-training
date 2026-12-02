
export default function decorate(block) {
  // Create social sharing container
  const share = document.createElement('div');
  share.className = 'article-header-share';

  // Share label
  const label = document.createElement('span');
  label.className = 'share-label';
  label.textContent = 'SHARE';

  share.append(label);

  // Current article URL
  const pageUrl = window.location.href;
  const pageTitle = document.title;

  // Social platforms
  const socialLinks = [
    {
      name: 'Facebook',
      icon: 'f',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`,
    },
    {
      name: 'X',
      icon: '𝕏',
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(pageTitle)}`,
    },
    {
      name: 'LinkedIn',
      icon: 'in',
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`,
    },
    {
      name: 'Email',
      icon: '✉',
      url: `mailto:?subject=${encodeURIComponent(pageTitle)}&body=${encodeURIComponent(pageUrl)}`,
    },
  ];

  socialLinks.forEach((item) => {
    const link = document.createElement('a');

    link.className = `share-icon share-${item.name.toLowerCase()}`;
    link.href = item.url;
    link.setAttribute('aria-label', `Share via ${item.name}`);
    link.title = `Share via ${item.name}`;

    if (item.name === 'Email') {
      link.textContent = item.icon;
    } else {
      link.textContent = item.icon;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }

    share.append(link);
  });

  // Add social sharing section
  block.append(share);
}
