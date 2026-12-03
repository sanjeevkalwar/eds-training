let instanceCount = 0;

export default function decorate(block) {
  const rows = [...block.children];

  if (rows.length !== 2) return;

  // Extract the label and content from each row
  const tabs = rows.map((row) => {
    const fields = row.firstElementChild?.children;

    return {
      label: fields?.[0]?.textContent.trim(),
      content: fields?.[1],
    };
  });

  // Validate the extracted fields
  if (tabs.some((tab) => !tab.label || !tab.content)) {
    return;
  }

  instanceCount += 1;
  const id = `state-tabs-${instanceCount}`;

  const tabList = document.createElement('div');
  tabList.className = 'state-tabs-list';
  tabList.setAttribute('role', 'tablist');

  const panels = document.createElement('div');
  panels.className = 'state-tabs-panels';

  // Handle tab switching
  function activateTab(index) {
    [...tabList.children].forEach((button, i) => {
      const active = i === index;

      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;

      panels.children[i].hidden = !active;
    });
  }

  // Create buttons and content panels
  tabs.forEach((tab, index) => {
    const tabId = `${id}-tab-${index}`;
    const panelId = `${id}-panel-${index}`;

    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'state-tab';
    button.textContent = tab.label;
    button.id = tabId;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panelId);

    const panel = document.createElement('div');

    panel.className = 'state-tab-panel';
    panel.id = panelId;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.tabIndex = 0;

    // Move content into the corresponding panel
    panel.append(...tab.content.childNodes);

    button.addEventListener('click', () => {
      activateTab(index);
    });

    button.addEventListener('keydown', (event) => {
      let next = index;

      if (event.key === 'ArrowRight') {
        next = (index + 1) % tabs.length;
      } else if (event.key === 'ArrowLeft') {
        next = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        next = 0;
      } else if (event.key === 'End') {
        next = tabs.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      activateTab(next);
      tabList.children[next].focus();
    });

    tabList.append(button);
    panels.append(panel);
  });

  block.replaceChildren(tabList, panels);

  // Activate first tab by default
  activateTab(0);
}
