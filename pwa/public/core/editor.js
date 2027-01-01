import { KEY_GROUPS } from './keys.js';

import { el, $ } from './dom.js';

export function createEditor({ registry, store, ctx }) {
  let bindings = {};
  let editing = null;
  const NONE = '';

  function describe(key) {
    const binding = bindings[key.id];
    return binding ? registry.summarize(binding) : '—';
  }

  function renderList() {
    const list = $('config-list');
    list.replaceChildren();
    for (const group of KEY_GROUPS) {
      list.append(el('div', { className: 'config-section-title', textContent: group.title }));
      for (const key of group.keys) {
        const row = el('div', { className: 'config-row' },
          el('span', { className: 'config-key', textContent: key.label }),
          el('span', { className: 'config-meta', textContent: describe(key) }));
        row.dataset.key = key.id;
        row.addEventListener('click', () => openEditor(key));
        list.append(row);
      }
    }
  }

  function refreshList() {
    for (const group of KEY_GROUPS) {
      for (const key of group.keys) {
        const row = document.querySelector(`[data-key="${key.id}"] .config-meta`);
        if (row) row.textContent = describe(key);
      }
    }
  }

  function actionOptions() {
    const frag = document.createDocumentFragment();
    frag.append(el('option', { value: NONE, textContent: '— None —' }));
    for (const p of registry.plugins) {
      const group = el('optgroup', { label: p.label });
      for (const a of p.actions) group.append(el('option', { value: `${p.id}/${a.type}`, textContent: a.label }));
      frag.append(group);
    }
    return frag;
  }

  function buildField(field, value) {
    let input;
    if (field.kind === 'select') {
      const options = typeof field.options === 'function' ? field.options(ctx) : field.options;
      const all = value && !options.includes(value) ? [value, ...options] : options;
      input = el('select', {}, el('option', { value: '', textContent: 'Choose…' }), ...all.map(o => el('option', { value: o, textContent: o })));
    } else {
      input = el('input', { type: field.kind === 'number' ? 'number' : 'text' });
      if (field.kind === 'number') { input.min = field.min ?? ''; input.max = field.max ?? ''; input.inputMode = 'decimal'; }
      else Object.assign(input, { autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
      if (field.placeholder) input.placeholder = field.placeholder;
    }
    input.className = 'field-input';
    input.value = value ?? '';
    const wrap = el('label', { className: 'field' }, el('span', { textContent: field.label }), input);
    return { input, wrap };
  }

  function renderFields(card, values) {
    card.fieldsEl.replaceChildren();
    card.inputs = {};
    for (const f of card.action.fields) {
      const { input, wrap } = buildField(f, values[f.name] ?? card.action.defaults?.[f.name]);
      card.inputs[f.name] = input;
      card.fieldsEl.append(wrap);
    }
  }

  function selectAction(value, values) {
    const [pluginId, type] = value ? value.split('/') : [null, null];
    editing.pluginId = pluginId;
    editing.action = pluginId ? registry.getAction(pluginId, type) : null;
    editing.inputs = {};
    $('fields').replaceChildren();
    for (const f of editing.action?.fields ?? []) {
      const { input, wrap } = buildField(f, values[f.name] ?? editing.action.defaults?.[f.name]);
      editing.inputs[f.name] = input;
      $('fields').append(wrap);
    }
  }

  function openEditor(key) {
    editing = { key, pluginId: null, action: null, inputs: {} };
    const binding = bindings[key.id];
    const select = $('action-select');
    select.replaceChildren(actionOptions());
    const known = binding && registry.getAction(binding.plugin, binding.action);
    select.value = known ? `${binding.plugin}/${binding.action}` : NONE;
    selectAction(select.value, known ? (known.toFields?.(binding.params ?? {}) ?? binding.params ?? {}) : {});
    $('modal-title').textContent = `Key ${key.label}`;
    $('modal-error').textContent = '';
    $('modal-ok').disabled = false;
    $('edit-modal').hidden = false;
    $('view-home').inert = true;
    document.body.classList.add('modal-open');
  }

  function closeEditor() {
    $('edit-modal').hidden = true;
    $('view-home').inert = false;
    document.body.classList.remove('modal-open');
    editing = null;
  }

  async function save() {
    const okBtn = $('modal-ok');
    okBtn.disabled = true;
    $('modal-error').textContent = '';
    try {
      let binding = null;
      if (editing.action) {
        const values = {};
        for (const f of editing.action.fields) {
          const raw = editing.inputs[f.name].value.trim();
          values[f.name] = f.kind === 'number' ? (raw === '' ? NaN : Number(raw)) : raw;
        }
        const params = editing.action.prepare ? await editing.action.prepare(values, ctx) : values;
        binding = { plugin: editing.pluginId, action: editing.action.type, params };
      }
      await store.save(editing.key.id, binding);
      closeEditor();
    } catch (e) {
      console.error('Failed to save', e);
      $('modal-error').textContent = e.message || 'Could not save';
      okBtn.disabled = false;
    }
  }

  $('modal-cancel').addEventListener('click', closeEditor);
  $('edit-modal').addEventListener('click', e => { if (e.target === e.currentTarget) closeEditor(); });
  $('modal-ok').addEventListener('click', save);
  $('action-select').addEventListener('change', e => selectAction(e.target.value, {}));

  let rendered = false;
  return {
    update(newBindings) {
      bindings = newBindings;
      if (!rendered) { renderList(); rendered = true; } else refreshList();
    },
  };
}
