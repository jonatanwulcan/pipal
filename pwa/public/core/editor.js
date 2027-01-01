import { KEY_GROUPS } from './keys.js';

import { el, $ } from './dom.js';

export function createEditor({ registry, store, ctx }) {
  let bindings = {};
  let editing = null;

  function describe(key) {
    const steps = bindings[key.id];
    return steps?.length ? steps.map(s => registry.summarize(s)).join(' → ') : '—';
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

  function addCard(step) {
    const pluginId = step?.plugin ?? registry.plugins[0].id;
    const type = step?.action ?? registry.plugins[0].actions[0].type;
    const card = { pluginId, action: registry.getAction(pluginId, type) };
    const select = el('select', { className: 'field-input' }, actionOptions());
    select.value = `${pluginId}/${type}`;
    card.fieldsEl = el('div', { className: 'fields' });
    const remove = el('button', { className: 'btn-text', textContent: 'Remove', type: 'button' });
    card.el = el('div', { className: 'step-card' }, el('div', { className: 'step-head' }, select, remove), card.fieldsEl);

    const initial = step && card.action ? (card.action.toFields?.(step.params ?? {}) ?? step.params ?? {}) : {};
    if (!card.action) {
      card.action = registry.plugins[0].actions[0]; card.pluginId = registry.plugins[0].id;
      select.value = `${card.pluginId}/${card.action.type}`;
    }
    renderFields(card, initial);

    select.addEventListener('change', () => {
      const [pid, t] = select.value.split('/');
      card.pluginId = pid; card.action = registry.getAction(pid, t);
      renderFields(card, {});
    });
    remove.addEventListener('click', () => {
      editing.cards = editing.cards.filter(c => c !== card);
      card.el.remove();
    });
    editing.cards.push(card);
    $('steps').append(card.el);
  }

  function openEditor(key) {
    editing = { key, cards: [] };
    $('modal-title').textContent = `Key ${key.label}`;
    $('steps').replaceChildren();
    $('modal-error').textContent = '';
    $('modal-ok').disabled = false;
    for (const step of bindings[key.id] ?? []) addCard(step);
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
      const steps = [];
      for (const card of editing.cards) {
        const values = {};
        for (const f of card.action.fields) {
          const raw = card.inputs[f.name].value.trim();
          values[f.name] = f.kind === 'number' ? (raw === '' ? NaN : Number(raw)) : raw;
        }
        const params = card.action.prepare ? await card.action.prepare(values, ctx) : values;
        steps.push({ plugin: card.pluginId, action: card.action.type, params });
      }
      await store.save(editing.key.id, steps);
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
  $('modal-add').addEventListener('click', () => addCard(null));

  let rendered = false;
  return {
    update(newBindings) {
      bindings = newBindings;
      if (!rendered) { renderList(); rendered = true; } else refreshList();
    },
  };
}
