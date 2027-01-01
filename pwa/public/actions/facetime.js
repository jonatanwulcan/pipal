const randomSubject = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map(b => String.fromCharCode(97 + (b % 26))).join('');
};

export default {
  id: 'facetime',
  label: 'FaceTime',
  settings: {
    title: 'FaceTime contacts',
    field: 'contacts',
    keyLabel: 'Contact',
    valueLabel: 'Trigger subject',
    generateValue: randomSubject,
  },
  actions: [
    {
      type: 'call',
      label: 'Call contact',
      fields: [{
        name: 'contact', label: 'Contact', kind: 'select',
        options: ctx => Object.keys(ctx.secrets.facetime?.contacts ?? {}).sort(),
      }],
      defaults: { contact: '' },
      async prepare(values) {
        if (!values.contact) throw new Error('Choose a contact (add contacts in Settings)');
        return { contact: values.contact };
      },
      summary: p => `FaceTime ${p.contact}`,
    },
  ],
};
