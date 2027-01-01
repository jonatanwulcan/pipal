function parseLink(input) {
  const m = input.match(/open\.spotify\.com\/(track|album)\/([A-Za-z0-9]{22})/);
  if (m) return { kind: m[1], id: m[2] };
  if (/^[A-Za-z0-9]{22}$/.test(input)) return { kind: 'track', id: input };
  return null;
}

async function lookupName({ kind, id }, ctx) {
  const idToken = await ctx.getIdToken();
  const resp = await fetch(`/api/${kind}s?ids=${id}`, { headers: { Authorization: `Bearer ${idToken}` } });
  const name = (await resp.json())[id]?.name;
  if (!name) throw new Error(`Could not look up that ${kind} on Spotify`);
  return name;
}

export default {
  id: 'spotify',
  label: 'Spotify',
  actions: [
    {
      type: 'play',
      label: 'Play track or album',
      fields: [{ name: 'link', label: 'Spotify link', kind: 'text', placeholder: 'Paste Spotify track or album link…' }],
      defaults: { link: '' },
      toFields: p => ({ link: p.id ? `https://open.spotify.com/${p.kind}/${p.id}` : '' }),
      async prepare(values, ctx) {
        const parsed = parseLink(values.link);
        if (!parsed) throw new Error('Not a Spotify track or album link');
        return { ...parsed, name: await lookupName(parsed, ctx) };
      },
      summary: p => p.name || `${p.kind} ${p.id}`,
    },
    {
      type: 'story',
      label: 'Play random story',
      fields: [],
      summary: () => 'Random story',
    },
    {
      type: 'stop',
      label: 'Stop playback',
      fields: [],
      summary: () => 'Stop music',
    },
  ],
};
