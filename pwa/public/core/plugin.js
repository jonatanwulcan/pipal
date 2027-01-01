export function validatePlugin(plugin) {
  const where = `plugin '${plugin?.id}'`;
  if (!plugin || typeof plugin.id !== 'string' || !plugin.id) throw new Error('plugin needs an id');
  if (typeof plugin.label !== 'string') throw new Error(`${where} needs a label`);
  if (!Array.isArray(plugin.actions) || plugin.actions.length === 0) throw new Error(`${where} needs actions`);
  const seen = new Set();
  for (const a of plugin.actions) {
    if (typeof a.type !== 'string' || typeof a.label !== 'string') throw new Error(`${where}: action needs type and label`);
    if (seen.has(a.type)) throw new Error(`${where}: duplicate action '${a.type}'`);
    seen.add(a.type);
    if (!Array.isArray(a.fields)) throw new Error(`${where}.${a.type} needs fields`);
    for (const f of a.fields) {
      if (f.kind === 'select' && typeof f.options !== 'function' && !Array.isArray(f.options)) throw new Error(`${where}.${a.type}.${f.name} needs options`);
    }
    if (typeof a.summary !== 'function') throw new Error(`${where}.${a.type} needs summary()`);
  }
  if (plugin.settings) {
    const st = plugin.settings;
    if (typeof st.field !== 'string' || typeof st.title !== 'string') throw new Error(`${where} settings need field and title`);
  }
  return plugin;
}
