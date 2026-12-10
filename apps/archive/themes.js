// Site themes. Loaded in <head> so the saved theme is applied before the page paints.
// Each theme sets the page colors and the olive logo colors (fruit, shine, stem, leaf).
(function () {
  const THEMES = [
    { id: 'olive', name: 'Olive', scheme: 'dark',
      c: { bg: '#0d0f0c', bg2: '#141712', panel: '#181c16', panel2: '#1f241c', line: '#2a3026', text: '#eef1ea', muted: '#98a090', faint: '#6f776a', accent: '#9bbf4b', accent2: '#b6d86a', 'on-accent': '#10140b' },
      logo: { tile: '#1f241c', fruit: '#9bbf4b', shine: '#d7ec9e', stem: '#55702a', leaf: '#6f8f35' } },
    { id: 'midnight', name: 'Midnight', scheme: 'dark',
      c: { bg: '#0b0e17', bg2: '#11151f', panel: '#151a26', panel2: '#1c2232', line: '#283045', text: '#e9edf7', muted: '#93a0ba', faint: '#67718a', accent: '#6ea8ff', accent2: '#98c1ff', 'on-accent': '#08101f' },
      logo: { tile: '#1c2232', fruit: '#4f6db8', shine: '#b9cdf5', stem: '#2b3d6e', leaf: '#6ea8ff' } },
    { id: 'grape', name: 'Grape', scheme: 'dark',
      c: { bg: '#110c17', bg2: '#17101f', panel: '#1c1426', panel2: '#251a32', line: '#352645', text: '#f2ecf8', muted: '#a897bb', faint: '#78698b', accent: '#b07cf0', accent2: '#c9a2f7', 'on-accent': '#170a26' },
      logo: { tile: '#251a32', fruit: '#7b3fbf', shine: '#d9bdf7', stem: '#4a2570', leaf: '#9be06a' } },
    { id: 'ember', name: 'Ember', scheme: 'dark',
      c: { bg: '#130c0a', bg2: '#1a110e', panel: '#201511', panel2: '#2a1c16', line: '#3d2a21', text: '#f7ede8', muted: '#b59d91', faint: '#86706a', accent: '#f07a45', accent2: '#f79b6f', 'on-accent': '#200b02' },
      logo: { tile: '#2a1c16', fruit: '#d9452e', shine: '#f7b9a8', stem: '#7a2a1a', leaf: '#f0a03c' } },
    { id: 'ocean', name: 'Ocean', scheme: 'dark',
      c: { bg: '#081113', bg2: '#0d171a', panel: '#101d21', panel2: '#16272c', line: '#22383e', text: '#e8f4f5', muted: '#8fb0b5', faint: '#628086', accent: '#3fc9c0', accent2: '#72ddd6', 'on-accent': '#031615' },
      logo: { tile: '#16272c', fruit: '#2a9d94', shine: '#a9ebe4', stem: '#165a55', leaf: '#5fd3ff' } },
    { id: 'black-olive', name: 'Black Olive', scheme: 'dark',
      c: { bg: '#000000', bg2: '#0a0a0a', panel: '#111111', panel2: '#1a1a1a', line: '#2a2a2a', text: '#f2f2f2', muted: '#9a9a9a', faint: '#6a6a6a', accent: '#e8e8e8', accent2: '#ffffff', 'on-accent': '#000000' },
      logo: { tile: '#1a1a1a', fruit: '#2b2b2b', shine: '#8a8a8a', stem: '#4a4a4a', leaf: '#7a9a4a' } },
    { id: 'light', name: 'Light', scheme: 'light',
      c: { bg: '#f6f5ef', bg2: '#ecebe3', panel: '#ffffff', panel2: '#f0efe7', line: '#dcdacf', text: '#1d2119', muted: '#646a5c', faint: '#8d9284', accent: '#5f8a1e', accent2: '#4f7614', 'on-accent': '#ffffff' },
      logo: { tile: '#e6ecd8', fruit: '#7fa83a', shine: '#e5f2c4', stem: '#3f5a18', leaf: '#5f8a1e' } },
  ];

  function logoSVG(l, size) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${size ? ` width="${size}" height="${size}"` : ''} aria-hidden="true"><rect width="64" height="64" rx="16" fill="${l.tile}"/><ellipse cx="30" cy="36" rx="15" ry="18" fill="${l.fruit}" transform="rotate(-20 30 36)"/><ellipse cx="26" cy="31" rx="4" ry="6" fill="${l.shine}" opacity=".7" transform="rotate(-20 26 31)"/><path d="M36 20 Q44 8 52 10" stroke="${l.stem}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M44 12 Q52 4 58 12 Q50 18 44 12Z" fill="${l.leaf}"/></svg>`;
  }

  function apply(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    const root = document.documentElement;
    for (const k in t.c) root.style.setProperty('--' + k, t.c[k]);
    root.style.setProperty('color-scheme', t.scheme);
    root.dataset.theme = t.id;
    // Browser tab icon
    let link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.append(link); }
    link.type = 'image/svg+xml';
    link.href = 'data:image/svg+xml,' + encodeURIComponent(logoSVG(t.logo));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t.c.bg;
    // On-page logos
    document.querySelectorAll('[data-logo]').forEach(el => { el.innerHTML = logoSVG(t.logo, el.dataset.logo); });
    try { localStorage.setItem('oga:theme', t.id); } catch { /* storage blocked */ }
    return t;
  }

  let saved = 'olive';
  try { saved = localStorage.getItem('oga:theme') || 'olive'; } catch { /* ignore */ }
  window.OGA_THEMES = { list: THEMES, apply, logoSVG, current: () => document.documentElement.dataset.theme || 'olive' };
  apply(saved);
  document.addEventListener('DOMContentLoaded', () => apply(window.OGA_THEMES.current()));
})();
