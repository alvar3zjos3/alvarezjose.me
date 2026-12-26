// Ilustraciones del portafolio. Las formas son decorativas y no representan datos del perfil.
function calendar() {
  let cubes = "";
  for (let i = 0; i < 13; i++) {
    for (let j = 0; j < 11; j++) {
      const x = 420 + (i - j) * 34;
      const y = 116 + (i + j) * 17;
      const v = (0.5 + 0.5 * Math.sin(i * 54 + j * 32)) ** 1.5;
      const h = Math.round(
        8 + v * Math.min(140, (i + j) * 20) * (1 - 0.35 * Math.cos(j)),
      );
      const c = 100 + Math.round(145 * v);
      cubes += `<g transform="translate(${x} ${y})">
        <path fill="#252525" d="M-31 0v-${h}l31 15v${h}z"/>
        <path fill="url(#side)" d="M0 15v-${h}l31-15v${h}z"/>
        <path fill="rgb(${c},${c},${c})" d="M0 ${15 - h}l-31-15 31-15 31 15z"/>
      </g>`;
    }
  }
  return `<defs><linearGradient id="side" x2="0" y2="1"><stop stop-color="#aaa"/><stop offset="1" stop-color="#444"/></linearGradient></defs>
    <rect width="900" height="560" fill="#171717"/>${cubes}`;
}

function stats() {
  let ticks = "";
  for (let i = 0; i < 120; i++) {
    const length = i % 5 === 0 ? 14 : 6;
    ticks += `<path transform="rotate(${3 * i})" d="M0-233v${length}" stroke="#777"/>`;
  }
  const rings = [80, 62, 47, 23].map((n, i) => {
    const r = 190 - 39 * i;
    return `<circle r="${r}" stroke="#c2c2bf"/><circle r="${r}" pathLength="100" stroke="#111" stroke-dasharray="${n} 100" transform="rotate(-90)"/>`;
  });
  return `<rect width="900" height="560" fill="#e1e1de"/>
    <g transform="translate(450 280)">${ticks}<g stroke-width="31" fill="none">${rings.join("")}</g>
    <path d="M-25 16V4M-8 16v-36M9 16v-24M26 16V-16" stroke="#111" stroke-width="9"/></g>`;
}

function workflow() {
  const tile = (x, y, icon) => `<g transform="translate(${x} ${y})">
    <rect x="-66" y="-58" width="132" height="132" rx="34" fill="#aaa"/>
    <rect x="-66" y="-66" width="132" height="132" rx="34" fill="url(#tile)" stroke="#111" stroke-width="2"/>
    <path d="${icon}" stroke="#111" stroke-linecap="round" stroke-linejoin="round" stroke-width="7" fill="none"/></g>`;
  return `<defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#999"/></pattern>
    <linearGradient id="tile" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ccc"/></linearGradient></defs>
    <rect width="900" height="560" fill="#d2d2d2"/><rect width="900" height="560" fill="url(#grid)"/>
    <path d="M180 280h80q45 0 45-45v-30q0-45 45-45h195q45 0 45 45v150q0 45-45 45H350q-45 0-45-45v-90m285 15h130" stroke-width="4" stroke="#111" fill="none"/>
    ${tile(175, 280, "M-15-24l39 24-39 24Z")}${tile(450, 160, "M-16-18l-17 18 17 18M16-18l17 18-17 18M6-25l-12 50")}
    ${tile(450, 400, "M-26-26h52v52h-52zM-25 15l15-15 11 11 12-12 13 13M8-12h.2")}
    ${tile(725, 280, "M-25 0l17 17 33-34")}`;
}

function likes() {
  let dots = "";
  for (let i = -16; i <= 16; i++) {
    for (let j = -16; j <= 16; j++) {
      const x = i / 13,
        y = j / 13;
      if ((x * x + y * y - 1) ** 3 < x * x * y * y * y) {
        const wave = 0.5 + 0.5 * Math.cos(Math.hypot(i + 4, j - 5) * 0.51);
        const r = (2.1 + wave * 4.8).toFixed(1);
        dots += `<circle cx="${450 + 16 * i}" cy="${298 - 15 * j}" r="${r}"/>`;
      }
    }
  }
  return `<rect width="900" height="560" fill="#191919"/><g fill="#eee">${dots}</g>`;
}

const art = {
  "dev-readme-contributions": calendar,
  "dev-readme-stats": stats,
  "dev-readme-stats-action": workflow,
  "likes-de-tiktok": likes,
};

export function cover(slug) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">${art[slug]()}</svg>`;
}
