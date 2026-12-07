
export default function decorate(block) {
  const rows = [...block.children];

  const displayVariant = rows[2]?.textContent.trim().toLowerCase() || 'full';

  if (displayVariant === 'title-only') {
    // Remove date and authoring-only fields
    rows[1]?.remove();
    rows[2]?.remove();
    // Do not generate social sharing
    return;
  }

  const share = document.createElement('div');
  share.className = 'article-header-share';

  const label = document.createElement('span');
  label.className = 'share-label';
  label.textContent = 'SHARE';

  share.append(label);

  const pageUrl = window.location.href;
  const pageTitle = document.title;

  const socialLinks = [
    {
      name: 'Facebook',
      icon: 'fa-brands fa-facebook-f',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`,
    },
    {
      name: 'X',
      icon: 'fa-brands fa-x-twitter',
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(pageTitle)}`,
    },
    {
      name: 'LinkedIn',
      icon: 'fa-brands fa-linkedin-in',
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`,
    },
    {
      name: 'Email',
      icon: 'fa-solid fa-envelope',
      url: `mailto:?subject=${encodeURIComponent(pageTitle)}&body=${encodeURIComponent(pageUrl)}`,
    },
  ];

  socialLinks.forEach((item) => {
    const link = document.createElement('a');

    link.className = `share-icon ${item.name.toLowerCase()}`;
    link.href = item.url;
    link.setAttribute('aria-label', `Share via ${item.name}`);
    link.title = `Share via ${item.name}`;

    if (item.name !== 'Email') {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }

    const icon = document.createElement('i');
    icon.className = item.icon;
    icon.setAttribute('aria-hidden', 'true');

    link.append(icon);
    share.append(link);
  });

  block.append(share);
}
