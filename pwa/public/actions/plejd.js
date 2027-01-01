export default {
  id: 'plejd',
  label: 'Lamp',
  actions: [
    {
      type: 'set_dim',
      label: 'Set dim level',
      fields: [{ name: 'percent', label: 'Brightness (%)', kind: 'number', min: 0, max: 100 }],
      defaults: { percent: 100 },
      async prepare(values) {
        const p = values.percent;
        if (!Number.isFinite(p) || p < 0 || p > 100) throw new Error('Brightness must be between 0 and 100');
        return { percent: p };
      },
      summary: p => `Dim lamp to ${p.percent}%`,
    },
    {
      type: 'off',
      label: 'Turn off',
      fields: [],
      summary: () => 'Lamp off',
    },
  ],
};
