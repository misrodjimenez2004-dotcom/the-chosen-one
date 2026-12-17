const paths: Record<string, string> = {
  swords:
    'M1 1h4v2h2v2h2v2h2v2h2v2h2v-1h2V8h2v4h-2v2h2v2h2v2h2v4h-4v-2h-2v-2h-2v2h-4v-2h2v-2h-2v-2H9v-2H7v-2H5V8H3V6H1zM22 1v5h-2v2h-2v2h-2v2h-2V9h-2V7h2V5h2V3h2V1zM7 13h2v2h2v2H9v2H7v2H5v2H1v-4h2v-2h2v-2H3v-3h4z',
  people:
    'M5 3h6v2h2v6h-2v2H5v-2H3V5h2zM3 15h10v2h2v5H1v-5h2zM15 5h5v2h2v5h-2v2h-5zM16 16h5v1h2v5h-6v-5h-1z',
  pin: 'M7 1h10v2h3v3h2v8h-2v2h-2v2h-2v2h-2v3h-4v-3H8v-2H6v-2H4v-2H2V6h2V3h3zM9 6v7h6V6z',
  full: 'M2 2h8v3H5v5H2zm12 0h8v8h-3V5h-5zM2 14h3v5h5v3H2zm17 0h3v8h-8v-3h5z',
  sound:
    'M1 9h4V7h2V5h2V3h3v18H9v-2H7v-2H5v-2H1zM14 8h2v2h2v4h-2v2h-2zm4-4h2v2h2v3h2v6h-2v3h-2v2h-2v-4h2V8h-2z',
  mute: 'M1 9h4V7h2V5h2V3h3v18H9v-2H7v-2H5v-2H1zm13-1h3v2h3V8h3v3h-2v2h2v3h-3v-2h-3v2h-3v-3h2v-2h-2z',
  home: 'M10 2h4v2h2v2h3v2h2v2h2v3h-3v9h-6v-7h-4v7H4v-9H1v-3h2V8h2V6h3V4h2z',
  restart:
    'M2 3h3v3h2V4h3V2h7v2h3v3h2v10h-2v3h-3v2H8v-2H5v-4h4v2h7v-2h2V8h-3V6h-4v2H9v2h3v3H2z',
  pause: 'M5 3h5v18H5zm9 0h5v18h-5z',
  play: 'M5 2h3v2h3v2h3v2h3v2h3v4h-3v2h-3v2h-3v2H8v2H5z',
  close:
    'M3 3h4v3h3v3h4V6h3V3h4v5h-3v3h-2v2h2v3h3v5h-4v-3h-3v-3h-4v3H7v3H3v-5h3v-3h2v-2H6V8H3z',
}
export const icon = (name: string) =>
  name === 'coin'
    ? '<img alt="Coins" src="/icon.svg">'
    : '<svg viewBox="0 0 24 24" fill="currentColor" shape-rendering="crispEdges"><path fill-rule="evenodd" d="' +
      paths[name] +
      '"/></svg>'
