import { validatePlugin } from './plugin.js';

export function createRegistry(plugins) {
  const byId = new Map();
  for (const p of plugins) {
    validatePlugin(p);
    if (byId.has(p.id)) throw new Error(`duplicate plugin '${p.id}'`);
    byId.set(p.id, p);
  }
  return {
    plugins: [...byId.values()],
    getAction(pluginId, type) {
      return byId.get(pluginId)?.actions.find(a => a.type === type) ?? null;
    },
    summarize(step) {
      const action = this.getAction(step.plugin, step.action);
      if (!action) return `${step.plugin}.${step.action}`;
      return action.summary(step.params ?? {});
    },
  };
}
