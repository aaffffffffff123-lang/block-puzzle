/* Shared by games. Supply a message catalog and a game-specific preference key. */
function createGameI18n({ messages, fallback, storageKey }) {
  const supported = tag => Object.prototype.hasOwnProperty.call(messages, tag);
  let preference = 'auto';
  try {
    const saved = localStorage.getItem(storageKey);
    if (supported(saved)) preference = saved;
  } catch { /* The selection still works for this visit. */ }

  function resolveLanguage() {
    if (preference !== 'auto') return preference;
    for (const tag of [...(navigator.languages || []), navigator.language || '']) {
      const base = tag.toLowerCase().split('-')[0];
      if (supported(base)) return base;
    }
    return fallback;
  }

  let language = resolveLanguage();
  const bindings = new Map();
  const selects = document.querySelectorAll('[data-language-select]');

  function render(element, attribute, { key, values }) {
    const pattern = key ? (messages[language][key] ?? messages[fallback][key] ?? key) : '';
    const value = pattern.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
    if (attribute === 'textContent') element.textContent = value;
    else element.setAttribute(attribute, value);
  }

  // Keep the message and its arguments so an open dialog or temporary hint
  // can be translated without invoking the game action that displayed it.
  function bind(element, key, values = {}, attribute = 'textContent') {
    if (!bindings.has(element)) bindings.set(element, new Map());
    const binding = { key, values };
    bindings.get(element).set(attribute, binding);
    render(element, attribute, binding);
  }

  function refresh() {
    language = resolveLanguage();
    document.documentElement.lang = language;
    for (const [element, attributes] of bindings) {
      for (const [attribute, binding] of attributes) render(element, attribute, binding);
    }
    for (const select of selects) select.value = preference;
  }

  document.documentElement.lang = language;
  for (const attribute of ['textContent', 'aria-label', 'title', 'content']) {
    const marker = attribute === 'textContent' ? 'data-i18n' : 'data-i18n-' + attribute;
    for (const element of document.querySelectorAll('[' + marker + ']')) {
      bind(element, element.getAttribute(marker), {}, attribute);
    }
  }
  for (const select of selects) {
    select.value = preference;
    select.addEventListener('change', () => {
      if (select.value !== 'auto' && !supported(select.value)) return;
      preference = select.value;
      try {
        if (preference === 'auto') localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, preference);
      } catch { /* Keep the in-memory preference. */ }
      refresh();
    });
  }
  window.addEventListener('languagechange', () => {
    if (preference === 'auto') refresh();
  });

  return { bind };
}
