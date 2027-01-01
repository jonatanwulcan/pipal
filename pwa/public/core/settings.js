import { el, $ } from './dom.js';

export function createSettings({ registry, store, secrets }) {
  let sections = [];

  function addRow(section, key, value) {
    const keyInput = el('input', { className: 'field-input', placeholder: section.setting.keyLabel, value: key, autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
    const valueInput = el('input', { className: 'field-input', placeholder: section.setting.valueLabel, value, autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
    const row = { keyInput, valueInput };
    const remove = el('button', { className: 'btn-text', textContent: 'Remove', type: 'button' });
    const buttons = el('div', { className: 'step-head' });
    if (section.setting.generateValue) {
      const generate = el('button', { className: 'btn-text', textContent: 'Generate', type: 'button' });
      generate.addEventListener('click', () => { valueInput.value = section.setting.generateValue(); });
      buttons.append(generate);
    }
    buttons.append(remove);
    row.el = el('div', { className: 'step-card' }, keyInput, valueInput, buttons);
    remove.addEventListener('click', () => {
      section.rows = section.rows.filter(r => r !== row);
      row.el.remove();
    });
    section.rows.push(row);
    section.rowsEl.append(row.el);
  }

  function render() {
    const body = $('settings-body');
    body.replaceChildren();
    sections = [];
    for (const plugin of registry.plugins.filter(p => p.settings)) {
      const section = { plugin, setting: plugin.settings, rows: [], rowsEl: el('div', { className: 'steps' }), errorEl: el('div', { className: 'modal-error' }) };
      const add = el('button', { className: 'btn-text', textContent: `+ Add ${plugin.settings.keyLabel.toLowerCase()}`, type: 'button' });
      add.addEventListener('click', () => addRow(section, '', plugin.settings.generateValue?.() ?? ''));
      const save = el('button', { className: 'modal-ok-btn', textContent: 'Save', type: 'button' });
      save.addEventListener('click', async () => {
        const map = {};
        for (const r of section.rows) {
          const k = r.keyInput.value.trim();
          const v = r.valueInput.value.trim();
          if (!k && !v) continue;
          if (!k || !v) { section.errorEl.textContent = 'Every row needs both fields'; return; }
          if (k in map) { section.errorEl.textContent = `Duplicate: ${k}`; return; }
          map[k] = v;
        }
        save.disabled = true;
        section.errorEl.textContent = '';
        try {
          await store.saveSecret(plugin.id, plugin.settings.field, map);
          section.errorEl.textContent = 'Saved';
        } catch (e) {
          section.errorEl.textContent = e.message || 'Could not save';
        }
        save.disabled = false;
      });
      body.append(el('div', { className: 'config-section-title', textContent: plugin.settings.title }), section.rowsEl, add, section.errorEl, save);
      for (const [k, v] of Object.entries(secrets[plugin.id]?.[plugin.settings.field] ?? {})) addRow(section, k, v);
      sections.push(section);
    }
  }

  return { open() { render(); }, hasSettings: registry.plugins.some(p => p.settings) };
}
