let instanceCount = 0;

export default function decorate(block) {
  const tabGroups = [...block.children];

  if (tabGroups.length < 2) return;

  const tabs = tabGroups.slice(0, 2).map((group, index) => {
    const fields = [...group.children];

    const label = fields[0]?.textContent.trim()
      || `Tab ${index + 1}`;

    const content = document.createElement('div');

    fields.slice(1).forEach((field) => {
      content.append(...field.childNodes);
    });

    return {
      label,
      content,
    };
  });

  instanceCount += 1;

  const uniqueId = `state-tabs-${instanceCount}`;

  const tabList = document.createElement('div');
  tabList.className = 'state-tabs-list';
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'State disclosures');

  const panels = document.createElement('div');
  panels.className = 'state-tabs-panels';

  function activateTab(index) {
    const buttons = [...tabList.children];
    const panelElements = [...panels.children];

    buttons.forEach((button, i) => {
      const isActive = i === index;

      button.classList.toggle('active', isActive);
      button.setAttribute('aria-selected', String(isActive));
      button.tabIndex = isActive ? 0 : -1;

      panelElements[i].hidden = !isActive;
    });
  }

  tabs.forEach((tab, index) => {
    const tabId = `${uniqueId}-tab-${index}`;
    const panelId = `${uniqueId}-panel-${index}`;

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

    panel.append(tab.content);

    button.addEventListener('click', () => {
      activateTab(index);
    });

    button.addEventListener('keydown', (event) => {
      let nextIndex = index;

      if (event.key === 'ArrowRight') {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      activateTab(nextIndex);
      tabList.children[nextIndex].focus();
    });

    tabList.append(button);
    panels.append(panel);
  });

  block.replaceChildren(tabList, panels);

  activateTab(0);
}
