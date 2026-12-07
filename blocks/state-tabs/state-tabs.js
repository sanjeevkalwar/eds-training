import { moveInstrumentation } from '../../scripts/ue.js';

let instanceCount = 0;

export default function decorate(block) {
  const rows = [...block.children];
  const tabs = [];

  for (let index = 0; index < rows.length; index += 2) {
    tabs.push({
      label: rows[index]?.firstElementChild,
      content: rows[index + 1]?.firstElementChild,
    });
  }

  if (tabs.length !== 2 || tabs.some((tab) => !tab.label?.textContent.trim() || !tab.content)) {
    return;
  }

  instanceCount += 1;
  const id = `state-tabs-${instanceCount}`;
  const tabList = document.createElement('div');
  tabList.className = 'state-tabs-list';
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'State disclosures');
  const panels = document.createElement('div');
  panels.className = 'state-tabs-panels';

  function activateTab(index) {
    [...tabList.children].forEach((button, buttonIndex) => {
      const active = buttonIndex === index;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      panels.children[buttonIndex].hidden = !active;
    });
  }

  tabs.forEach((tab, index) => {
    const tabId = `${id}-tab-${index}`;
    const panelId = `${id}-panel-${index}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'state-tab';
    button.textContent = tab.label.textContent.trim();
    button.id = tabId;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panelId);
    moveInstrumentation(tab.label, button);

    const panel = document.createElement('div');
    panel.className = 'state-tab-panel';
    panel.id = panelId;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.tabIndex = 0;
    moveInstrumentation(tab.content, panel);
    panel.append(...tab.content.childNodes);

    button.addEventListener('click', () => activateTab(index));
    button.addEventListener('keydown', (event) => {
      const nextByKey = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      const next = nextByKey[event.key];
      if (next === undefined) return;
      event.preventDefault();
      activateTab(next);
      tabList.children[next].focus();
    });

    tabList.append(button);
    panels.append(panel);
  });

  block.replaceChildren(tabList, panels);
  activateTab(0);
}
