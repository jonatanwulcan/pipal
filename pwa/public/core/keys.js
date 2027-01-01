const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => ({ id: `KEY_${c}`, label: c }));
letters.push(
  { id: 'KEY_LEFTBRACE', label: 'Å' },
  { id: 'KEY_APOSTROPHE', label: 'Ä' },
  { id: 'KEY_SEMICOLON', label: 'Ö' },
);

export const KEY_GROUPS = [
  { title: 'Letters', keys: letters },
  { title: 'Numbers', keys: [...'1234567890'].map(c => ({ id: `KEY_${c}`, label: c })) },
  { title: 'Function keys', keys: Array.from({ length: 12 }, (_, i) => ({ id: `KEY_F${i + 1}`, label: `F${i + 1}` })) },
  { title: 'Special', keys: [
    { id: 'KEY_ESC', label: 'Esc' }, { id: 'KEY_SPACE', label: 'Space' }, { id: 'KEY_ENTER', label: 'Enter' },
    { id: 'KEY_BACKSPACE', label: 'Backspace' }, { id: 'KEY_TAB', label: 'Tab' }, { id: 'KEY_CAPSLOCK', label: 'Caps Lock' },
    { id: 'KEY_SYSRQ', label: 'Print Screen' }, { id: 'KEY_SCROLLLOCK', label: 'Scroll Lock' }, { id: 'KEY_PAUSE', label: 'Pause' },
  ] },
  { title: 'Navigation', keys: [
    { id: 'KEY_INSERT', label: 'Insert' }, { id: 'KEY_HOME', label: 'Home' }, { id: 'KEY_PAGEUP', label: 'Page Up' },
    { id: 'KEY_DELETE', label: 'Delete' }, { id: 'KEY_END', label: 'End' }, { id: 'KEY_PAGEDOWN', label: 'Page Down' },
    { id: 'KEY_UP', label: '↑' }, { id: 'KEY_DOWN', label: '↓' }, { id: 'KEY_LEFT', label: '←' }, { id: 'KEY_RIGHT', label: '→' },
  ] },
  { title: 'Numpad', keys: [
    { id: 'KEY_NUMLOCK', label: 'Num Lock' }, { id: 'KEY_KPSLASH', label: 'Num /' }, { id: 'KEY_KPASTERISK', label: 'Num *' },
    { id: 'KEY_KPMINUS', label: 'Num −' }, { id: 'KEY_KPPLUS', label: 'Num +' }, { id: 'KEY_KPENTER', label: 'Num Enter' },
    { id: 'KEY_KPDOT', label: 'Num .' },
    ...[...'0123456789'].map(c => ({ id: `KEY_KP${c}`, label: `Num ${c}` })),
  ] },
];

export const ALL_KEYS = KEY_GROUPS.flatMap(g => g.keys);
