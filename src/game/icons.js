// Merayap icon set: one flat, rounded, outlined style (24x24 grid, ink outline, bright fills) used in place of emoji everywhere in the game.
// Each icon is a list of shapes, drawn identically as inline SVG (DOM) or on a canvas (mini-games):
//   ['c', cx, cy, r, fill] circle · ['e', cx, cy, rx, ry, fill, rotDeg] ellipse · ['r', x, y, w, h, rx, fill] rounded rect
//   ['p', d, fill] path (filled + outlined) · ['l', d, colour, width] open stroke (round caps) · a trailing {s:0} turns the outline off.
// Text can embed icons as {name}: withIcons('{coin} 12') -> HTML, richText(ctx, '{coin} 12', ...) -> canvas.
const INK = '#1A1B3A';
const NS = { s: 0 };

function person({ skin = '#F2C4A0', hair = '#2B1D16', cloth = '#3B6FA0', hijab = '', beard = false, cap = false, glasses = false, bun = false, tails = false, grey = false } = {}) {
  const h = grey ? '#CFCFD6' : hair, sh = [];
  sh.push(['p', 'M3 23c0-5.2 3.8-7.4 9-7.4s9 2.2 9 7.4z', cloth]);
  if (hijab) { sh.push(['p', 'M12 2.8c-4 0-6.6 2.8-6.6 7 0 3.2 1 5.4 2 6.6 1.2 1.2 3 1.8 4.6 1.8s3.4-.6 4.6-1.8c1-1.2 2-3.4 2-6.6 0-4.2-2.6-7-6.6-7z', hijab]); sh.push(['e', 12, 10.6, 4.4, 4.9, skin]); }
  else {
    if (bun) sh.push(['c', 12, 2.6, 2.4, h]);
    if (tails) { sh.push(['c', 4.6, 9, 2.2, h]); sh.push(['c', 19.4, 9, 2.2, h]); }
    sh.push(['c', 12, 10.2, 6.2, skin]);
    sh.push(['p', 'M5.7 9.8C5.7 5.8 8.4 3.8 12 3.8s6.3 2 6.3 6c-1.6-1.8-3.8-2.6-6.3-2.6S7.3 8 5.7 9.8z', h]);
  }
  sh.push(['c', 9.5, 10.6, .95, INK, 0, NS], ['c', 14.5, 10.6, .95, INK, 0, NS]);
  if (glasses) sh.push(['l', 'M7.6 10.6h3.8M12.6 10.6h3.8', INK, 1], ['c', 9.5, 10.6, 2, 'none', 0, { s: 1 }], ['c', 14.5, 10.6, 2, 'none', 0, { s: 1 }]);
  if (beard) sh.push(['p', 'M7.6 12.8c1 3.2 2.6 4.4 4.4 4.4s3.4-1.2 4.4-4.4c-1.4 1.1-2.8 1.5-4.4 1.5s-3-.4-4.4-1.5z', hair, NS]);
  sh.push(['l', 'M10.4 13.6c.9.8 2.3.8 3.2 0', beard ? '#F2E6CF' : INK, 1.2]);
  if (cap) { sh.push(['p', 'M2 6.5L12 2l10 4.5-10 4.5z', '#22252B']); sh.push(['l', 'M20 7.5v5', '#FFC93C', 1.4]); sh.push(['c', 20, 13.2, 1, '#FFC93C', 0, NS]); }
  return sh;
}
const face = (fill, brows, mouth, extra = []) => [['c', 12, 12, 10, fill], ['c', 8.4, 10, 1.3, INK, 0, NS], ['c', 15.6, 10, 1.3, INK, 0, NS], ...brows, ['l', mouth, INK, 1.7], ...extra];

export const ICONS = {
  coin: [['c', 12, 12, 10, '#FFC93C'], ['c', 12, 12, 6.6, '#FFE27A', 0, { s: 0 }], ['l', 'M10 16.5v-9h2.8a2.5 2.5 0 0 1 0 5H10', INK, 1.8]],
  star: [['p', 'M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.3 6.1 20.5l1.2-6.6L2.5 9.3l6.6-.9z', '#FFC93C']],
  starOff: [['p', 'M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.3 6.1 20.5l1.2-6.6L2.5 9.3l6.6-.9z', '#D9CFC0']],
  moon: [['p', 'M15.5 3.2a9 9 0 1 0 5.3 15.3A7.6 7.6 0 0 1 15.5 3.2z', '#FFD66B'], ['c', 9.6, 10.2, 1.1, '#E8B94A', 0, { s: 0 }], ['c', 12.4, 15, .8, '#E8B94A', 0, { s: 0 }]],
  bag: [['p', 'M6 9.4c0-3.6 2.6-6 6-6s6 2.4 6 6v10.2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z', '#FFC93C'], ['p', 'M6 10.4c2 1.6 4 2.2 6 2.2s4-.6 6-2.2v-1c-1.8 1.2-3.8 1.8-6 1.8s-4.2-.6-6-1.8z', '#E03E36'], ['r', 8.6, 14.4, 6.8, 4.6, 1.6, '#FFE27A'], ['l', 'M9.6 4.6c.3-1.4 1.2-2 2.4-2s2.1.6 2.4 2', INK, 1.4], ['c', 12, 12, 1, INK, 0, NS]],
  lamp: [['p', 'M3 13c0-4.6 3.4-8 9-8s9 3.4 9 8z', '#3B6FA0'], ['r', 2.6, 13, 18.8, 3.6, 1.8, '#2A5078'], ['c', 12, 10, 3.2, '#FFF3B0'], ['l', 'M12 4.4V2.6M5.6 6.4L4.4 5.2M18.4 6.4l1.2-1.2', '#FFC93C', 1.6], ['p', 'M5 19.6l-1.8 2M12 19.6v2.2M19 19.6l1.8 2', 'none', { s: 0 }], ['l', 'M7.6 20h8.8', '#FFC93C', 1.6]],
  shirt: [['p', 'M8.6 3.6L3 7l2.4 4 2.2-1.2V20.4h8.8V9.8L18.6 11 21 7l-5.6-3.4c-.6 1.6-1.8 2.4-3.4 2.4S9.2 5.2 8.6 3.6z', '#3FA27A'], ['l', 'M12 6v14', '#2B7A5A', 1.2]],
  songkok: [['p', 'M5 8.4c0-1.8 3-3 7-3s7 1.2 7 3V17H5z', '#1A1B3A'], ['p', 'M5 13h14v4H5z', '#FFC93C'], ['l', 'M7.4 15h9.2', INK, 1.1]],
  mapi: [['p', 'M3 6.4l6-2.2 6 2.2 6-2.2V18l-6 2.2-6-2.2-6 2.2z', '#F2E0B0'], ['l', 'M9 4.2v13.8M15 6.4v13.8', INK, 1.3], ['c', 12, 11.6, 1.6, '#E03E36']],
  badge: [['p', 'M12 2.8l2.4 1.6 2.8-.2 1.2 2.6 2.4 1.5-.8 2.7.8 2.7-2.4 1.5-1.2 2.6-2.8-.2L12 19.2l-2.4-1.6-2.8.2-1.2-2.6-2.4-1.5.8-2.7-.8-2.7 2.4-1.5 1.2-2.6 2.8.2z', '#FFC93C'], ['p', 'M12 7.4l1.4 2.9 3.2.4-2.3 2.2.6 3.1L12 14.4l-2.9 1.6.6-3.1-2.3-2.2 3.2-.4z', '#E03E36', NS]],
  kain: [['p', 'M4 5h16l-1.4 15.4H5.4z', '#B33A4A'], ['l', 'M4.6 10h14.8M5 15h14', '#FFC93C', 1.4], ['l', 'M9 5l-.6 15.4M15 5l.6 15.4', '#7A1F2E', 1]],
  coat: [['p', 'M8.4 3.4L3.2 7.4 5 11l2-1v11h10V10l2 1 1.8-3.6-5.2-4c-.8 1.6-2 2.4-3.6 2.4S9.2 5 8.4 3.4z', '#F2F2F2'], ['l', 'M12 5.6V21', '#C8341F', 1.6], ['r', 14, 12, 2.6, 2.6, .6, '#E03E36', 0, NS]],
  net: [['l', 'M3 21L10 12', '#8A5A3A', 2.2], ['p', 'M7 12c0-5 4-9 9-9 2.4 0 4.4 1.2 5 2.8-.6 4.8-5 9.2-10 9.2-2 0-3.2-1-4-3z', '#E9EEF5'], ['l', 'M10 8l7 7M14 5l5 5M8 11l5 5', '#9AA3B5', 1.1]],
  trap: [['p', 'M5 7c0-2.4 3-4 7-4s7 1.6 7 4v10c0 2.4-3 4-7 4s-7-1.6-7-4z', '#D9A55A'], ['l', 'M5 11c2 1.6 4 2 7 2s5-.4 7-2M5 15.4c2 1.4 4 1.8 7 1.8s5-.4 7-1.8', '#A8782E', 1.3], ['l', 'M12 3v18', '#A8782E', 1.2]],
  kayak: [['p', 'M1.6 15.2c4-3.4 9.4-4.6 20.8-3.2-5 5.4-14 6.2-20.8 3.2z', '#F2B032'], ['l', 'M7 10.4l10 8.4', '#8A5A3A', 1.8], ['p', 'M4.8 8.2l3.6 2-1.4 2.2-3.6-2z', '#2F8FD8'], ['p', 'M17 17.2l3.6 2-1.4 2.2-3.6-2z', '#2F8FD8'], ['c', 12.6, 12.6, 1.6, '#1A1B3A', 0, NS]],
  atv: [['c', 6, 17, 3.6, '#2B2B33'], ['c', 18, 17, 3.6, '#2B2B33'], ['c', 6, 17, 1.2, '#9AA3B5', 0, NS], ['c', 18, 17, 1.2, '#9AA3B5', 0, NS], ['p', 'M4 15.4l2.6-5 5.4-.4 1.8-3H18l-1.2 3.4 3.2 5z', '#E36A2E'], ['r', 8.6, 8.4, 6.4, 2, 1, '#1A1B3A'], ['l', 'M14.4 6.8l1.6-2.4', '#1A1B3A', 1.6]],
  guppy: [['p', 'M2.4 11.6c3-4.4 8-5.6 12-3.4l5.4-3.2-1.2 5.6 1.2 5.6-5.4-3.2c-4 2.2-9 1-12-3.4z', '#FF8A3D'], ['p', 'M17.2 7.4l5 -2.6-1.2 6.8 1.2 6.8-5-2.6z', '#5CC8F0'], ['c', 7.2, 10.4, 1.1, '#1A1B3A', 0, NS], ['l', 'M10 9c1 1.6 1 3.4 0 5', '#C9541A', 1.2]],
  tent: [['p', 'M2.4 20L12 4l9.6 16z', '#2F8FD8'], ['p', 'M12 4l9.6 16H15z', '#1E6FB0', NS], ['p', 'M9.6 20L12 13l2.4 7z', '#1A1B3A'], ['l', 'M12 4V2.4', INK, 1.4]],
  heart: [['p', 'M12 20.6C5 15.2 2.7 11.6 2.7 8.4A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 9.3 2c0 3.2-2.3 6.8-9.3 12.2z', '#F0504A']],
  check: [['l', 'M5 12.5l4.6 4.6L19 7.2', '#2E9D5E', 3.4]],
  cross: [['l', 'M6 6l12 12M18 6L6 18', '#E03E36', 3.4]],
  lock: [['l', 'M8 10.5V8a4 4 0 0 1 8 0v2.5', INK, 2.4], ['r', 5, 10.5, 14, 10.5, 3, '#FFC93C'], ['c', 12, 15.6, 1.6, INK, 0, NS]],
  bulb: [['p', 'M12 2.4a6.6 6.6 0 0 0-3.7 12c.7.6 1.1 1.3 1.1 2.1h5.2c0-.8.4-1.5 1.1-2.1A6.6 6.6 0 0 0 12 2.4z', '#FFE27A'], ['r', 9.3, 17.8, 5.4, 3, 1.4, '#9AA3B5'], ['l', 'M10.2 20.8h3.6', INK, 1.2]],
  arrowL: [['l', 'M14.5 5L7.5 12l7 7', INK, 3.2]], arrowR: [['l', 'M9.5 5l7 7-7 7', INK, 3.2]],
  arrowTo: [['l', 'M3.5 12h15M13 6l6 6-6 6', INK, 2.6]],
  arrowsL: [['l', 'M11 6l-6 6 6 6M19 6l-6 6 6 6', INK, 2.6]], arrowsR: [['l', 'M5 6l6 6-6 6M13 6l6 6-6 6', INK, 2.6]],
  clock: [['c', 12, 12, 9.5, '#FFF7E6'], ['l', 'M12 6.5V12l3.6 2.2', INK, 2]],
  timer: [['r', 9.5, 1.8, 5, 2.4, 1, INK], ['c', 12, 13.5, 8.2, '#FFF7E6'], ['l', 'M12 8.5v5l3 1.8', INK, 2]],
  leaf: [['p', 'M3.5 20.5C3.5 10 9.5 3.8 20.5 3.5c0 10.5-6 16.7-17 17z', '#4FAF55'], ['l', 'M3.8 20.2L14.5 9.5', '#2E7A3A', 1.5]],
  wind: [['l', 'M3 8.5h11a3 3 0 1 0-3-3', '#7FA8D4', 2.4], ['l', 'M3 13h15a3 3 0 1 1-3 3', '#7FA8D4', 2.4], ['l', 'M3 17.5h6', '#7FA8D4', 2.4]],
  flame: [['p', 'M12 2.4c1.2 4.2 6 6.2 6 11.2a6 6 0 0 1-12 0c0-2.2 1-3.6 2.2-4.8.2 1.6.8 2.4 1.7 2.8C9.6 8.4 10.6 5.2 12 2.4z', '#FF7A2F'], ['p', 'M12 21a3.2 3.2 0 0 1-3.2-3.2c0-2.2 2-3 3.2-5.4 1.2 2.4 3.2 3.2 3.2 5.4A3.2 3.2 0 0 1 12 21z', '#FFD84D', NS]],
  camera: [['r', 2.5, 7, 19, 13.5, 3.2, '#E9EEF5'], ['p', 'M8 7l1.5-2.6h5L16 7z', '#CBD3DF'], ['c', 12, 13.8, 4.6, '#3B6FA0'], ['c', 12, 13.8, 2.2, '#9FD0F2', 0, NS]],
  trophy: [['l', 'M7 5.5H3.8c0 3.4 1.6 5 3.8 5.4M17 5.5h3.2c0 3.4-1.6 5-3.8 5.4', INK, 1.6], ['p', 'M7 3.5h10v6.2a5 5 0 0 1-10 0z', '#FFC93C'], ['r', 10.4, 14.4, 3.2, 4, 0, '#E0A400'], ['r', 7.4, 18.2, 9.2, 3.2, 1.4, '#B98300']],
  trash: [['p', 'M6 8.4h12l-1 12.2a1.6 1.6 0 0 1-1.6 1.4H8.6A1.6 1.6 0 0 1 7 20.6z', '#9AA3B5'], ['r', 4.4, 5.4, 15.2, 2.8, 1.4, '#6B7388'], ['r', 9.4, 2.6, 5.2, 2.8, 1, '#6B7388'], ['l', 'M10 11.5v6.5M14 11.5v6.5', '#FFFFFF', 1.4]],
  fan: [['p', 'M12 20.5L3 8.6a14.4 14.4 0 0 1 18 0z', '#FF8FAB'], ['l', 'M12 20.5L7 7.2M12 20.5V6.2M12 20.5l5-13.3', '#FFFFFF', 1.1], ['r', 10.8, 19.6, 2.4, 3.2, 1, '#8A5A3A']],
  plate: [['c', 12, 12, 9.2, '#FFF7E6'], ['c', 12, 12, 5.4, '#E9DFC6', 0, NS]],
  speech: [['p', 'M4 4.6h16a2.2 2.2 0 0 1 2.2 2.2v8.2A2.2 2.2 0 0 1 20 17.2h-7l-5.2 4v-4H4a2.2 2.2 0 0 1-2.2-2.2V6.8A2.2 2.2 0 0 1 4 4.6z', '#FFF7E6'], ['c', 8, 11, 1.2, INK, 0, NS], ['c', 12, 11, 1.2, INK, 0, NS], ['c', 16, 11, 1.2, INK, 0, NS]],
  info: [['c', 12, 12, 10, '#4A90D9'], ['l', 'M12 11v6', '#FFFFFF', 2.6], ['c', 12, 7.4, 1.5, '#FFFFFF', 0, NS]],
  question: [['c', 12, 12, 10, '#9A6FD0'], ['l', 'M9.2 9.3a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1-1.5 2', '#FFFFFF', 2.4], ['c', 12, 17.2, 1.4, '#FFFFFF', 0, NS]],
  // drinks and kopitiam
  coffee: [['l', 'M8 2.6c-1 1 1 1.8 0 3M12 2.6c-1 1 1 1.8 0 3', '#9AA3B5', 1.5], ['l', 'M16.8 11h1.2a2.6 2.6 0 0 1 0 5.2h-1.8', INK, 1.8], ['p', 'M4.4 9h12.4v6.2a5 5 0 0 1-5 5h-2.4a5 5 0 0 1-5-5z', '#FFF7E6'], ['e', 10.6, 9.4, 6.2, 1.7, '#6B4226']],
  tea: [['p', 'M5.6 5h12.8l-1.2 14.2a1.8 1.8 0 0 1-1.8 1.6H8.6a1.8 1.8 0 0 1-1.8-1.6z', '#F4C98A'], ['p', 'M6.2 8.6h11.6l-.8 10.6a1.4 1.4 0 0 1-1.4 1.2H8.4a1.4 1.4 0 0 1-1.4-1.2z', '#D9822B', NS], ['l', 'M9 3.6h6', INK, 1.6]],
  sugar: [['r', 2.6, 11.6, 10.4, 10, 2, '#FFFFFF'], ['r', 11, 5, 10.4, 10, 2, '#F2F6FA'], ['l', 'M5 14.5l3 .3M14 8l3 .3', '#BFD3E6', 1.2]],
  milk: [['p', 'M7 3.6h10l2.4 4.4V21H4.6V8z', '#FFFFFF'], ['r', 4.6, 10.4, 14.8, 6.2, 0, '#4A90D9', NS], ['l', 'M4.6 8h14.8', INK, 1.2], ['c', 12, 13.5, 1.6, '#FFFFFF', 0, NS]],
  ice: [['r', 3.6, 4.6, 16.8, 16.8, 3.4, '#BFE9FA'], ['l', 'M7 8.5l3.2-1.6M7 11.5V9', '#FFFFFF', 1.8], ['r', 11.4, 12, 6, 6, 1.6, '#E4F6FD', NS]],
  // food and produce
  chili: [['p', 'M16.4 5.4c1.9.3 3.2 2 3.2 4.8 0 5.8-5.4 9.8-13.8 11 3-3.2 4.2-6.2 4.2-9.6 0-2.8 2.4-5.2 6.4-6.2z', '#E03E36'], ['p', 'M16.4 5.4c0-1.6.9-2.8 2.6-3.4', '#2E9D5E', { s: 1 }]],
  fish: [['p', 'M2.6 12c3-5.6 9.2-6.6 13.2-2.6l5-3.4v12l-5-3.4c-4 4-10.2 3-13.2-2.6z', '#6FB3E0'], ['c', 7.2, 10.6, 1.1, INK, 0, NS], ['l', 'M11 9.5c1 1.6 1 3.4 0 5', '#3B7FB0', 1.4]],
  shrimp: [['p', 'M17.6 5.4c3.4 2 4 6.4 1.4 9.6-2.2 2.8-6 3.8-10.2 2.8 2.2-.8 4-2.2 4.4-4.4.4-2.6-1-4.2-3.2-4.8 1.6-3 4.6-4.4 7.6-3.2z', '#FF9B6B'], ['p', 'M8.8 17.8l-3.6 1.6 1-3.8zM8.8 17.8l-1 3.8-2.6-2.6z', '#E8704A', NS], ['l', 'M17.6 5.4c-.6-1.8-1.8-2.8-3.6-3', INK, 1.1], ['c', 17, 7.6, .8, INK, 0, NS]],
  shrimpDry: [['p', 'M17.6 5.4c3.4 2 4 6.4 1.4 9.6-2.2 2.8-6 3.8-10.2 2.8 2.2-.8 4-2.2 4.4-4.4.4-2.6-1-4.2-3.2-4.8 1.6-3 4.6-4.4 7.6-3.2z', '#E8A04A'], ['p', 'M8.8 17.8l-3.6 1.6 1-3.8zM8.8 17.8l-1 3.8-2.6-2.6z', '#C9792A', NS], ['l', 'M12 7.5l3.6 1M11.2 11l4.4 .6', '#FFE9C2', 1.2]],
  squid: [['p', 'M12 2.4c3.2 2 4.6 6 3.4 9.4h-6.8C7.4 8.4 8.8 4.4 12 2.4z', '#F2B7C6'], ['p', 'M7.2 11.6h9.6l-.6 3c-.2 1.8-1.2 3-.9 5-.9 0-1.6-.8-1.6-2.4-.6 1.6-.4 3-.1 4.2-1 0-1.6-1-1.8-2.4-.2 1.4-.8 2.4-1.8 2.4.3-1.2.5-2.6-.1-4.2 0 1.6-.7 2.4-1.6 2.4.3-2-.7-3.2-.9-5z', '#F2B7C6'], ['c', 10.2, 9.2, 1, INK, 0, NS], ['c', 13.8, 9.2, 1, INK, 0, NS]],
  crab: [['l', 'M5 14l-2.5 2.5M5.5 17.5L3 20.5M19 14l2.5 2.5M18.5 17.5l2.5 3', INK, 1.5], ['c', 4.2, 8, 2.8, '#E8553A'], ['c', 19.8, 8, 2.8, '#E8553A'], ['e', 12, 13.8, 8, 5.6, '#E8553A'], ['l', 'M9.6 8.4V10.6M14.4 8.4V10.6', INK, 1.4], ['c', 9.6, 8, 1.3, '#FFFFFF'], ['c', 14.4, 8, 1.3, '#FFFFFF']],
  spinach: [['p', 'M12 21.2C5 19.4 2.6 12.4 5.8 6c3-1.8 5.8-1 6.2 3 .4-4 3.2-4.8 6.2-3 3.2 6.4.8 13.4-6.2 15.2z', '#4FAF55'], ['l', 'M12 21V9.6M12 15l-3-3M12 13l3-3', '#2E7A3A', 1.3]],
  cucumber: [['e', 12, 12, 10, 4.6, '#3E9A4A', -40], ['l', 'M7.4 15.6l.6-.6M10.6 13.2l.6-.6M13.8 10.6l.6-.6M16.6 8.2l.6-.6', '#B6E3A8', 1.5]],
  eggplant: [['p', 'M14 5.4c4.4 0 7.4 4.2 5.4 9.2-2 5-8.2 7.4-11.4 5.2-3-2.2-1.2-7.2 1.8-10.4 1.4-1.6 2.8-4 4.2-4z', '#7B3FA3'], ['p', 'M12.6 5.6l1-3.2 2.4 2.4 2.6-.6-1.2 3z', '#4FAF55'], ['l', 'M9 11c-1 1.6-1.6 3.2-1.6 4.6', '#B58AD6', 1.4]],
  broccoli: [['p', 'M10.2 13l-1 8.2h5.6l-1-8.2z', '#8FD17A'], ['c', 7.4, 10, 4.4, '#3E9A4A'], ['c', 14, 7.6, 5, '#4FAF55'], ['c', 17.4, 12.2, 3.8, '#3E9A4A'], ['c', 11.6, 11.6, 4.2, '#4FAF55', 0, NS]],
  carrot: [['p', 'M18.4 6c1.6 1.6 1.4 3.4-.6 6.2L7 20.6 3.4 17 12.2 6.6c2.4-2.2 4.6-1.6 6.2-.6z', '#FF8A2F'], ['l', 'M10 10.4l2 2M7.6 13.6l2 2', '#C95E10', 1.3], ['l', 'M19 5l2.6-2.6M17.6 3.4l.4 3.4M20.6 6.6l-3.2.2', '#4FAF55', 1.8]],
  corn: [['p', 'M12 2.4c3.6 2 5.6 6.6 5.6 11.6 0 3.2-1.6 5.6-5.6 5.6s-5.6-2.4-5.6-5.6c0-5 2-9.6 5.6-11.6z', '#FFD84D'], ['p', 'M12 22c-3.6-.4-6.4-3.8-6.4-8 2 2.4 3.4 4.4 6.4 4.8 3-.4 4.4-2.4 6.4-4.8 0 4.2-2.8 7.6-6.4 8z', '#4FAF55'], ['l', 'M12 5v9M9 8.4v5M15 8.4v5', '#E8A100', 1.2]],
  onion: [['p', 'M12 3c1 3 6.4 5.4 6.4 10.4a6.4 6.4 0 0 1-12.8 0C5.6 8.4 11 6 12 3z', '#D6A3E0'], ['l', 'M12 6.6c-1.8 3-2.6 6-2 10M12 6.6c1.8 3 2.6 6 2 10', '#A86FBF', 1.3], ['l', 'M12 3V1.6', INK, 1.6]],
  garlic: [['p', 'M12 2.8c1.6 3.2 6.2 5.2 6.2 10.4 0 4.2-3 7.8-6.2 7.8s-6.2-3.6-6.2-7.8c0-5.2 4.6-7.2 6.2-10.4z', '#FFF7E6'], ['l', 'M12 6.8c-2.4 3.4-3 7.4-2 12.4M12 6.8c2.4 3.4 3 7.4 2 12.4', '#D8C9A8', 1.3]],
  ginger: [['p', 'M4.6 14.4c-1-3 1.2-5.2 3.8-5.2.6-2 3-3.2 5-2.2 2 .6 2.6 2.2 2 3.6 2.2 0 3.6 2 3.2 4.2-.6 2.6-3 3.6-5.2 3.2H9c-2.2 0-3.8-1-4.4-3.6z', '#E3C08A'], ['l', 'M9 10.6l1 1.4M14 9.4l.4 1.6M12.4 14.4l1.2.2', '#A9803F', 1.2]],
  lime: [['c', 12, 12, 9, '#BFE05A'], ['c', 12, 12, 6.4, '#E6F59A', 0, NS], ['l', 'M12 5.8v12.4M5.8 12h12.4M7.6 7.6l8.8 8.8M16.4 7.6l-8.8 8.8', '#BFE05A', 1.1]],
  coconut: [['c', 12, 12, 9.4, '#8A5A3A'], ['c', 9.2, 9.8, 1.3, '#4A2E1A', 0, NS], ['c', 14.8, 9.8, 1.3, '#4A2E1A', 0, NS], ['c', 12, 14, 1.3, '#4A2E1A', 0, NS], ['l', 'M6 7.4c1-1.6 2.4-2.6 4-3.2', '#B88A62', 1.3]],
  rice: [['e', 12, 17, 9.6, 3.8, '#FFF7E6'], ['p', 'M4.4 16a7.6 6.4 0 0 1 15.2 0z', '#FFFFFF'], ['p', 'M11.6 9.6c4.2 0 6.6 3.2 6.6 6.4h-6.6z', '#D9822B', NS], ['c', 8, 12.6, .7, '#E9DFC6', 0, NS], ['c', 9.6, 10.8, .7, '#E9DFC6', 0, NS]],
  drink: [['l', 'M13 6.4V2.6l3.6-1', INK, 1.6], ['p', 'M6.6 8.4h10.8l-1.4 12.6a1.4 1.4 0 0 1-1.4 1.2H9.4A1.4 1.4 0 0 1 8 21z', '#F0504A'], ['r', 5.2, 6, 13.6, 2.6, 1.2, '#FFF7E6'], ['l', 'M8.4 13h7.2', '#FFFFFF', 1.4]],
  dango: [['l', 'M12 1.6v21', INK, 1.6], ['c', 12, 6, 3.9, '#FF9BB8'], ['c', 12, 12.4, 3.9, '#FFF7E6'], ['c', 12, 18.6, 3.9, '#8FD17A']],
  rod: [['l', 'M3.6 21L18.6 3.6', '#8A5A3A', 2.2], ['l', 'M18.6 3.6c3 1 3.2 5.8 1.4 9.6', INK, 1.1], ['p', 'M20 13.2a1.6 1.6 0 1 1-3 .8', 'none', { s: 1 }], ['c', 5.8, 18, 2, '#C8341F']],
  worm: [['l', 'M4 16c0-4 4-4 4-1s4 3 4-1 4-4 4-1 3.6 2.6 3.6-.8', '#F29BA8', 4.2], ['l', 'M4 16c0-4 4-4 4-1s4 3 4-1 4-4 4-1 3.6 2.6 3.6-.8', '#FFC9D2', 1.4], ['c', 20.4, 11.6, .9, INK, 0, NS]],
  basket: [['p', 'M3 10.4h18l-1.8 9a2 2 0 0 1-2 1.6H6.8a2 2 0 0 1-2-1.6z', '#D9A55A'], ['l', 'M7 10.4l5-6.8 5 6.8', INK, 1.6], ['l', 'M8 14v4.4M12 14v4.4M16 14v4.4', '#A8782E', 1.4]],
  // faces
  smile: face('#FFD84D', [], 'M7.6 14.4c1.2 2.4 7.6 2.4 8.8 0'),
  meh: face('#FFD84D', [], 'M8 15.6h8'),
  angry: face('#F58F6A', [['l', 'M5.8 6.6l5 2M18.2 6.6l-5 2', INK, 1.8]], 'M8 16.4c1.4-1.6 6.6-1.6 8 0'),
  // people
  g0: person({ cloth: '#E8A100' }), g1: person({ grey: true, bun: true, cloth: '#9A6FD0', skin: '#E8B99A' }), g2: person({ hijab: '#E56BA0', cloth: '#E56BA0' }), g3: person({ beard: true, cloth: '#2E9D5E', skin: '#D9A074' }),
  g4: person({ grey: true, glasses: true, cloth: '#4A90D9', skin: '#E8B99A' }), g5: person({ tails: true, hair: '#4A2E1A', cloth: '#F0504A' }),
  s0: person({ cap: true, cloth: '#22252B' }), s1: person({ cap: true, tails: true, hair: '#4A2E1A', cloth: '#7B3FA3' }), s2: person({ hijab: '#3E9A9A', cap: true, cloth: '#22252B' }), s3: person({ cap: true, beard: true, cloth: '#22252B', skin: '#D9A074' }), s4: person({ cap: true, bun: true, cloth: '#22252B', skin: '#F6D7BE' }),
  cap: [['p', 'M2 9L12 4.4 22 9l-10 4.6z', '#22252B'], ['p', 'M6.4 11.6v4.2c0 1.4 2.6 2.8 5.6 2.8s5.6-1.4 5.6-2.8v-4.2L12 14z', '#3A3F4A'], ['l', 'M20.4 9.6v5.2', '#FFC93C', 1.5], ['c', 20.4, 15.4, 1.1, '#FFC93C', 0, NS]],
  // hospital
  pill: [['p', 'M7.6 3.6a4.6 4.6 0 0 1 6.5 0l6.3 6.3a4.6 4.6 0 0 1-6.5 6.5L7.6 10.1a4.6 4.6 0 0 1 0-6.5z', '#F0504A'], ['p', 'M10.8 6.8l6.4 6.4-3.2 3.2-6.4-6.4a4.6 4.6 0 0 1 3.2-3.2z', '#FFFFFF', NS]],
  ambulance: [['r', 1.6, 6.4, 14.4, 11, 2, '#FFFFFF'], ['p', 'M16 9.6h3.8l2.6 3.6v4.2H16z', '#FFFFFF'], ['l', 'M7.8 8.8v5.6M5 11.6h5.6', '#E03E36', 2.2], ['c', 6.6, 18.2, 2.2, '#3A3F4A'], ['c', 18, 18.2, 2.2, '#3A3F4A'], ['c', 6.6, 18.2, .8, '#CFCFD6', 0, NS], ['c', 18, 18.2, .8, '#CFCFD6', 0, NS]],
  bed: [['r', 2, 10, 20, 6, 2, '#FFFFFF'], ['r', 2, 7, 6, 6, 2.4, '#9FD0F2'], ['l', 'M2 8v12M22 12v8', INK, 2], ['r', 9, 10, 13, 4, 1.6, '#7FA8D4', NS]],
  bottle: [['r', 9, 2.4, 6, 3.6, 1.2, '#4A90D9'], ['p', 'M7.4 8.4A2.4 2.4 0 0 1 9.8 6h4.4a2.4 2.4 0 0 1 2.4 2.4v11.2a2 2 0 0 1-2 2H9.4a2 2 0 0 1-2-2z', '#FFB454'], ['r', 7.4, 11, 9.2, 5, 0, '#FFFFFF', NS], ['l', 'M12 12v3M10.5 13.5h3', '#E03E36', 1.3]],
  bandage: [['r', 2, 8.6, 20, 7, 3.4, '#F2C4A0'], ['r', 9, 8.6, 6, 7, 0, '#E8B186', NS], ['c', 11, 12.1, .6, '#B98860', 0, NS], ['c', 13, 12.1, .6, '#B98860', 0, NS]],
  lungs: [['p', 'M10.6 5v10.6c0 2.2-1.8 3.6-4 3.6-2.6 0-3.6-1.6-3.6-3.8 0-3 1.6-7.6 3.6-9.6 1.2-1.2 4-1.2 4-.2z', '#F58F9A'], ['p', 'M13.4 5v10.6c0 2.2 1.8 3.6 4 3.6 2.6 0 3.6-1.6 3.6-3.8 0-3-1.6-7.6-3.6-9.6-1.2-1.2-4-1.2-4-.2z', '#F58F9A'], ['l', 'M12 2.4v7', INK, 1.6]],
  baby: [['c', 12, 13, 8.2, '#F6D7BE'], ['l', 'M10.4 3.4c1.2 1.4 2.8 1.4 3.6 0', INK, 1.5], ['c', 9, 13, 1, INK, 0, NS], ['c', 15, 13, 1, INK, 0, NS], ['l', 'M10.4 16.4c.9.8 2.3.8 3.2 0', INK, 1.3], ['c', 7.6, 15.6, 1.4, '#F58F9A', 0, NS], ['c', 16.4, 15.6, 1.4, '#F58F9A', 0, NS]],
  clipboard: [['r', 4.4, 4.4, 15.2, 17.6, 2.4, '#E9D2A0'], ['r', 8.2, 2.4, 7.6, 4, 1.6, '#9AA3B5'], ['l', 'M8 11h8M8 14.4h8M8 17.8h5', INK, 1.5]],
  shield: [['p', 'M12 2.4l8 3v6c0 5-3.6 8.6-8 10.2-4.4-1.6-8-5.2-8-10.2v-6z', '#4A90D9'], ['l', 'M8.4 12l2.6 2.6 4.6-5', '#FFFFFF', 2.2]],
};

/** Colour variants (food in a different tint etc.) can be added by name here. */
const sizeOf = s => s || 18;
function svgShape(s) {
  const t = s[0], o = s[s.length - 1] && typeof s[s.length - 1] === 'object' && !Array.isArray(s[s.length - 1]) ? s[s.length - 1] : null, ns = o && o.s === 0, strokeOn = o && o.s === 1;
  const st = (fill, outline = true) => ` fill="${fill}"` + (outline && !ns ? ` stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"` : '');
  if (t === 'c') return `<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}"${st(s[4])}/>`;
  if (t === 'e') return `<ellipse cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}"${s[6] ? ` transform="rotate(${s[6]} ${s[1]} ${s[2]})"` : ''}${st(s[5])}/>`;
  if (t === 'r') return `<rect x="${s[1]}" y="${s[2]}" width="${s[3]}" height="${s[4]}" rx="${s[5]}"${st(s[6])}/>`;
  if (t === 'p') return `<path d="${s[1]}"${st(s[2])}${strokeOn ? '' : ''}/>`;
  if (t === 'l') return `<path d="${s[1]}" fill="none" stroke="${s[2]}" stroke-width="${s[3]}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return '';
}
const cache = new Map();
/** Inline SVG string for an icon. */
export function ic(name, size = 18, cls = '') {
  const sh = ICONS[name]; if (!sh) return '';
  let b = cache.get(name); if (!b) { b = sh.map(svgShape).join(''); cache.set(name, b); }
  return `<svg class="mic ${cls}" viewBox="0 0 24 24" width="${sizeOf(size)}" height="${sizeOf(size)}" aria-hidden="true" focusable="false">${b}</svg>`;
}
/** Replace {name} tokens in a string with inline icons (size in px). Other text is left as it is (callers escape it first if needed). */
export const withIcons = (str, size = 18) => String(str).replace(/\{(\w+)\}/g, (m, n) => ICONS[n] ? ic(n, size, 'inl') : m);

const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const pathCache = new Map();
/** Draw an icon centred at (cx, cy) on a canvas 2D context. */
export function drawIc(c, name, cx, cy, size = 18) {
  const sh = ICONS[name]; if (!sh) return; const k = size / 24;
  c.save(); c.translate(cx - size / 2, cy - size / 2); c.scale(k, k); c.lineJoin = 'round'; c.lineCap = 'round';
  for (const s of sh) {
    const t = s[0], last = s[s.length - 1], o = last && typeof last === 'object' && !Array.isArray(last) ? last : null, ns = o && o.s === 0;
    const fillStroke = fill => { if (fill && fill !== 'none') { c.fillStyle = fill; c.fill(); } if (!ns) { c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(); } };
    if (t === 'c') { c.beginPath(); c.arc(s[1], s[2], s[3], 0, 6.2832); fillStroke(s[4]); }
    else if (t === 'e') { c.beginPath(); c.ellipse(s[1], s[2], s[3], s[4], (s[6] || 0) * Math.PI / 180, 0, 6.2832); fillStroke(s[5]); }
    else if (t === 'r') { rrect(c, s[1], s[2], s[3], s[4], Math.min(s[5], s[3] / 2, s[4] / 2)); fillStroke(s[6]); }
    else if (t === 'p') { let p = pathCache.get(s[1]); if (!p) { p = new Path2D(s[1]); pathCache.set(s[1], p); } if (s[2] && s[2] !== 'none') { c.fillStyle = s[2]; c.fill(p); } if (!ns) { c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(p); } }
    else if (t === 'l') { let p = pathCache.get(s[1]); if (!p) { p = new Path2D(s[1]); pathCache.set(s[1], p); } c.strokeStyle = s[2]; c.lineWidth = s[3]; c.stroke(p); }
  }
  c.restore();
}

/** Canvas text with inline {icon} tokens. align: 'center' | 'left' | 'right'. Uses the context font already set by the caller (pass `font` to override). */
export function richText(c, str, x, y, size, color, align = 'center', font) {
  const parts = String(str).split(/(\{\w+\})/).filter(Boolean), isIc = p => /^\{\w+\}$/.test(p) && ICONS[p.slice(1, -1)];
  if (font) c.font = font; const isz = size * 1.15, gap = size * .28;
  const wid = parts.map(p => isIc(p) ? isz : c.measureText(p).width); let tot = wid.reduce((a, b) => a + b, 0) + gap * Math.max(0, parts.filter(isIc).length * 2 - (isIc(parts[0]) ? 1 : 0) - (isIc(parts[parts.length - 1]) ? 1 : 0));
  let px = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
  parts.forEach((p, i) => { if (isIc(p)) { if (i > 0 && !isIc(parts[i - 1])) px += gap; drawIc(c, p.slice(1, -1), px + isz / 2, y, isz); px += isz; if (i < parts.length - 1) px += gap; } else { c.fillStyle = color; c.fillText(p, px, y); px += wid[i]; } });
  return tot;
}
export const hasToken = s => typeof s === 'string' && s.indexOf('{') >= 0 && /\{\w+\}/.test(s);
export const plainText = s => String(s).replace(/\{\w+\}\s*/g, '');

// ---------- DOM safety net: any emoji that still reaches the page as text (older mini-game strings, dialogue, dictionaries) is swapped for the matching icon.
export const EMOJI = {
  '🥬': 'spinach', '🥒': 'cucumber', '🍆': 'eggplant', '🥦': 'broccoli', '🥕': 'carrot', '🌽': 'corn', '🌶': 'chili', '🧅': 'onion', '🧄': 'garlic', '🫚': 'ginger', '🍋': 'lime', '🥥': 'coconut',
  '🐟': 'fish', '🦐': 'shrimp', '🦑': 'squid', '🐠': 'fish', '🦀': 'crab', '🍤': 'shrimpDry', '🗣': 'speech', '❤': 'heart', '💡': 'bulb', '✅': 'check', '✔': 'check', '✓': 'check', '✖': 'cross', '✕': 'cross', '❌': 'cross',
  '🍛': 'rice', '🥤': 'drink', '🍡': 'dango', '🍽': 'plate', '🧑': 'g0', '👵': 'g1', '👩': 'g2', '🧔': 'g3', '👴': 'g4', '👧': 'g5', '💊': 'pill', '🚑': 'ambulance', '🛏': 'bed', '💁': 'info', '🧴': 'bottle',
  '🤕': 'bandage', '😮‍💨': 'lungs', '👶': 'baby', '🕐': 'clock', '❓': 'question', '📋': 'clipboard', '🧑‍🎓': 's0', '👩‍🎓': 's1', '🧕': 's2', '👨‍🎓': 's3', '👩🏻‍🎓': 's4', '🎓': 'cap', '💨': 'wind', '🍂': 'leaf',
  '➡➡': 'arrowsR', '⬅⬅': 'arrowsL', '➡': 'arrowR', '⬅': 'arrowL', '➜': 'arrowTo', '🪙': 'coin', '☕': 'coffee', '🍵': 'tea', '🍬': 'sugar', '🥛': 'milk', '🧊': 'ice', '🗑': 'trash', '🔥': 'flame', '🪭': 'fan',
  '🏆': 'trophy', '🎣': 'rod', '🪱': 'worm', '🧺': 'basket', '📷': 'camera', '🔒': 'lock', '😊': 'smile', '🙂': 'smile', '😐': 'meh', '😠': 'angry', '★': 'star', '⭐': 'star', '⏱': 'timer', '⚡': 'flame',
};
const EM_RX = new RegExp('(?:' + Object.keys(EMOJI).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'g');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'TITLE', 'SVG', 'CANVAS', 'NOSCRIPT']);
function fixText(n) {
  const v = n.nodeValue; if (!v || !EM_RX.test(v)) { EM_RX.lastIndex = 0; return; } EM_RX.lastIndex = 0;
  const p = n.parentNode; if (!p || SKIP.has(p.nodeName.toUpperCase()) || (p.closest && p.closest('svg'))) return;
  const frag = document.createDocumentFragment(); let last = 0, m;
  while ((m = EM_RX.exec(v))) { if (m.index > last) frag.append(v.slice(last, m.index)); const tpl = document.createElement('template'); tpl.innerHTML = ic(EMOJI[m[0].replace(/️$/, '')], '1.15em', 'inl'); frag.append(tpl.content); last = m.index + m[0].length; }
  EM_RX.lastIndex = 0; if (last < v.length) frag.append(v.slice(last)); p.replaceChild(frag, n);
}
function scan(el) {
  if (el.nodeType === 3) { fixText(el); return; } if (el.nodeType !== 1 || SKIP.has(el.nodeName.toUpperCase())) return;
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), hits = []; for (let n = tw.nextNode(); n; n = tw.nextNode()) if (n.nodeValue && n.nodeValue.length) hits.push(n); hits.forEach(fixText);
}
export function guardEmoji(root = document.body) {
  scan(root);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fixText(m.target); else m.addedNodes.forEach(scan); } }).observe(root, { childList: true, subtree: true, characterData: true });
}
