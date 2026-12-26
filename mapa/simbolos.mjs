// Os símbolos do mapa. Cada função devolve SVG com a base do desenho em (x, y).

const n = (v) => +v.toFixed(1);
export const linha = (pontos, fecha = false) =>
  pontos
    .map(([x, y], i) => {
      if (!i) return `M${n(x)} ${n(y)}`;
      const dx = n(n(x) - n(pontos[i - 1][0]));
      const dy = n(n(y) - n(pontos[i - 1][1]));
      return `l${dx}${dy < 0 ? "" : " "}${dy}`;
    })
    .join("") + (fecha ? "z" : "");

/** Curva suave que passa pelos meios dos segmentos. Dá ao litoral um traço de pena. */
export function costa(volta) {
  const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const total = volta.length;
  let [px, py] = meio(volta[total - 1], volta[0]).map(n);
  let d = `M${px} ${py}`;
  for (let i = 0; i < total; i++) {
    const [cx, cy] = volta[i].map(n);
    const [fx, fy] = meio(volta[i], volta[(i + 1) % total]).map(n);
    d += `q${n(cx - px)} ${n(cy - py)} ${n(fx - px)} ${n(fy - py)}`;
    [px, py] = [fx, fy];
  }
  return d.replace(/ -/g, "-") + "z";
}

function encosta(x0, y0, x1, y1, altura, r) {
  const passos = 4 + Math.round(altura / 18);
  const pontos = [];
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    const tremor = i && i < passos ? altura * 0.05 : 0;
    pontos.push([x0 + (x1 - x0) * t + (r() - 0.5) * tremor, y0 + (y1 - y0) * t ** 1.22 + (r() - 0.5) * tremor * 1.3]);
  }
  return pontos;
}

export function montanha(x, y, altura, r, { neve = false } = {}) {
  const largura = altura * (1.18 + r() * 0.22);
  const pico = [x + (r() - 0.55) * largura * 0.16, y - altura];
  const esquerda = encosta(x - largura * 0.52, y, ...pico, altura, r);
  const direita = encosta(x + largura * 0.54, y, ...pico, altura, r).reverse();
  const crista = [];
  const passos = 4 + Math.round(altura / 16);
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    crista.push([pico[0] + largura * (0.1 * t + (i % 2 ? 0.045 : -0.035) * Math.min(1, t * 3)), pico[1] + altura * 0.94 * t]);
  }
  let sulcos = "";
  const quantos = Math.round(altura / 8);
  for (let k = 1; k <= quantos; k++) {
    const t = k / (quantos + 1);
    const base = crista[Math.min(passos, Math.round(t * passos))];
    const limite = x + largura * 0.54 * t ** 0.86;
    const comprimento = (limite - base[0]) * (0.45 + r() * 0.35);
    if (comprimento > 2.5) sulcos += `M${n(base[0] + 1.5)} ${n(base[1] + 1)}l${n(comprimento)} ${n(comprimento * 0.92)}`;
  }
  let gelo = "";
  if (neve) {
    const ate = 0.34;
    const corteE = esquerda.filter(([, py]) => py < y - altura * (1 - ate));
    const corteD = direita.filter(([, py]) => py < y - altura * (1 - ate));
    const a = corteE[0] ?? pico;
    const b = corteD.at(-1) ?? pico;
    const w = b[0] - a[0];
    gelo = `<path class="neve" d="${linha([...corteE, ...corteD.slice(1), [b[0] - w * 0.2, b[1] + 3], [b[0] - w * 0.36, b[1] - 4], [b[0] - w * 0.55, b[1] + 5], [b[0] - w * 0.75, b[1] - 3], a], true)}"/>`;
  }
  return (
    `<path class="corpo" d="${linha([...esquerda, ...direita.slice(1)])}"/>` +
    `<path class="sombra" d="${linha([...direita, ...crista.slice(1).reverse()], true)}"/>${gelo}` +
    `<path class="sulco" d="${linha(crista)}${sulcos}"/>`
  );
}

export function colina(x, y, altura, r) {
  const l = altura * (1.25 + r() * 0.3);
  const a = altura;
  const topo = `M${n(x - l)} ${n(y)}c${n(l * 0.36)} ${n(-a * 0.25)} ${n(l * 0.45)} ${n(-a)} ${n(l * 0.95)} ${n(-a)}s${n(l * 0.72)} ${n(a * 0.72)} ${n(l * 1.08)} ${n(a)}`;
  let sulcos = "";
  for (let k = 0; k < 3; k++)
    sulcos += `M${n(x + l * (0.16 + k * 0.2))} ${n(y - a * (0.76 - k * 0.2))}q${n(l * 0.1)} ${n(a * 0.16)} ${n(l * 0.1)} ${n(a * (0.44 - k * 0.09))}`;
  return `<path class="corpo" d="${topo}"/><path class="sulco" d="${sulcos}"/>`;
}

export function vulcao(x, y, altura, r, { lava = true } = {}) {
  const largura = altura * 1.42;
  const boca = altura * 0.17;
  const topo = y - altura;
  const esquerda = encosta(x - largura * 0.52, y, x - boca, topo, altura, r);
  const direita = encosta(x + largura * 0.54, y, x + boca, topo, altura, r).reverse();
  let sulcos = "";
  for (let k = 1; k < 15; k++) {
    const t = k / 15;
    const px = x + boca * 0.75 + largura * 0.2 * t ** 1.3;
    const comprimento = largura * 0.2 * (0.3 + t * 0.62) * (0.75 + r() * 0.3);
    sulcos += `M${n(px)} ${n(topo + altura * t * 0.9)}l${n(comprimento)} ${n(comprimento * 1.1)}`;
  }
  for (let k = 0; k < 4; k++)
    sulcos += `M${n(x - boca - largura * (0.09 + k * 0.07))} ${n(topo + altura * (0.42 + k * 0.13))}l${n(-altura * 0.05)} ${n(altura * 0.09)}`;
  const rio = (dx, curva, ate) =>
    `M${n(x + dx)} ${n(topo + 2)}c${n(curva)} ${n(altura * 0.12)} ${n(-curva)} ${n(altura * 0.2)} ${n(curva * 0.4)} ${n(altura * ate * 0.55)}s${n(-curva * 0.8)} ${n(altura * ate * 0.25)} ${n(curva * 0.3)} ${n(altura * ate * 0.45)}`;
  const borda = `M${n(x - boca)} ${n(topo)}q${n(boca)} ${n(-altura * 0.055)} ${n(boca * 2)} 0q${n(-boca)} ${n(altura * 0.075)} ${n(-boca * 2)} 0z`;
  return (
    `<path class="corpo" d="${linha([...esquerda, ...direita])}"/>` +
    `<path class="sombra" d="${linha([[x + boca * 0.5, topo + 2], ...direita, [x + largura * 0.2, y], [x + largura * 0.09, y - altura * 0.42]], true)}"/>` +
    `<path class="sulco" d="${sulcos}"/>` +
    (lava
      ? `<path class="lava" d="${rio(-boca * 0.55, -9, 0.62)}${rio(boca * 0.05, 7, 0.42)}${rio(boca * 0.6, 10, 0.72)}"/>`
      : "") +
    `<path class="cratera" d="${borda}"/>`
  );
}

/** Símbolos repetidos: entram uma vez no arquivo e são reaproveitados com <use>. */
export const FIXOS =
  `<g id="pinho"><path class="copa" d="M0-17l-5 7h2.4l-4 6H-1v4h2v-4h5.6l-4-6H5z"/><path class="sulco" d="M1.2-13l2 3M1.4-8l3 4"/></g>` +
  `<g id="copado"><path class="copa" d="M-1 0v-4c-5 1-7.4-3-5.4-6-1-4 3-6 6-5 4-2 7.4 1 6.4 4.6 2.4 3-1 7-5 6.4v4z"/><path class="sulco" d="M2-12c2 .6 2.6 2 2 3.6M1-7.6c1.6.4 2.6-.2 3-1"/></g>` +
  `<g id="cidade"><path class="muro" d="M-15 0v-9h2v2h2v-2h2v2h1v-8l4.5-7 4.5 7v5h2v-2h2v2h1v-5l4-6 4 6V0z"/><path class="porta" d="M-3 0v-4a2.5 2.5 0 0 1 5 0V0zM-4.7-13.5h2v2.6h-2zM9-9h2v2.6H9z"/><path class="mastro" d="M-3.5-22v-9l7 2.5-7 2.5"/></g>` +
  `<g id="navio"><path class="casco" d="M-17-3c3 1 6 1.4 9 1.4h14c4 0 7-1.6 10-5l4-1c-2 6-5 11-10 13H-11c-4-2-6-5-6-8.4z"/><path class="vela" d="M-10-5c-3-6-2-12 1-17 4 3 7 10 5 17zM0-5c-3-8-2-16 1-22 6 5 9 14 7 22zM11-8c0-5 0-9-1-13 4 2 7 7 8 11z"/><path class="sulco" d="M-9.5-2v-22M.7-2v-28M10-3v-20M-12 2.6h22"/><path class="mastro" d="M.7-30l-7-1.6 7-2.4M10-6l12-6"/></g>` +
  `<g id="serpente"><path class="escama" d="M20 0C17-13 20-28 33-32c9-3 18 1 22 7l8 3-9 3c-4 1-8 1-11 0-4 1-5 5-4 10 1 4 2 6 2 9zM-10 0c0-19 26-19 26 0h-7c0-9-12-9-12 0zM-38 0c0-15 23-15 23 0h-6c0-7-11-7-11 0zM-58 0c-1-6-5-9-11-9 3-2 7-3 10-2 0-3-2-6-4-7 9 0 13 8 13 18z"/><path class="sulco" d="M36-32l-3-6 7 4M27-18l5 2M26-11l5 1M-3-13l1 4M4-14v4M-30-10l1 3M-24-11v3"/><circle class="olho" cx="46" cy="-26.5" r="1.9"/><path class="risco" d="M-76 4c5-3 8-3 13 0s8 3 13 0 8-3 13 0 8 3 13 0 8-3 13 0 8 3 13 0 8-3 13 0 8 3 13 0 8-3 13 0M-50 10c5-3 8-3 13 0s8 3 13 0M4 10c5-3 8-3 13 0s8 3 13 0"/></g>` +
  `<g id="bau"><path class="tampa" d="M-17-11c0-8 5-11 10-11H7c5 0 10 3 10 11z"/><path class="tampa" d="M-17-11h34V2h-34z"/><path class="sulco" d="M-9-22V2M9-22V2"/><path class="fecho" d="M-3.5-13h7v7h-7z"/></g>` +
  `<g id="dorminhoco"><path class="couro" d="M-37 3C-44-8-34-25-13-29 9-33 29-24 32-9 34-7 38-9 41-13L42-6C47-6 52-3 57 1 54 5 45 7 36 6 24 9-20 9-37 3z"/><path class="couro" d="M-22-7C-20-25-6-37 12-37 9-31 12-27 17-25 12-22 11-17 13-12 7-13 2-11 0-6-7-10-15-10-22-7zM12-37C2-30-3-19 0-6M12-37C9-29 9-21 13-12"/><path class="couro" d="M-37 3C-46 1-52-6-49-13-55-13-58-18-58-22-53-21-49-20-46-17-44-9-38-5-28-3z"/><path class="sulco" d="M44-1.5q2.5 1.8 5 .4"/></g>` +
  `<g id="nuvem"><path class="algodao" d="M-46 12C-58 12-60-2-48-4-48-16-32-20-26-11-22-26 2-27 5-12 14-20 29-14 27-3 40-6 50 6 40 12z"/><path class="sulco" d="M-34 4c-6 0-7-6-2-7M-14-2c-6-1-6-8 0-9 5 0 7 5 3 7M12 3c-5-1-5-7 0-7.5 4 0 6 4 3 6M-28 12H-6M4 7h18"/></g>` +
  `<path id="onda" d="M-11 0c2.5-4 5-4 7.3 0 2.5-4 5-4 7.3 0 2.5-4 5-4 7.3 0"/>`;

const CORPO =
  "M-50 11C-42 15-32 11-25 5-17-2-8-4 1-4 7-4 11-7 14-12 17-17 22-20 28-19L25-26 33-19.5 44-14.5C43-12 38-11 31-11 26-10 24-8 22-4 19 4 13 8 5 8L7 13 1 9C-6 8-12 7-17 10L-15 15-21 12C-31 18-42 18-50 11L-60 15-57 9-61 3z";
const ASA = {
  perto: [
    "M9-3C5-15 2-27-7-41-11-34-18-31-27-31-22-24-24-18-31-13-22-14-15-9-13-2-6-4 2-4 9-3zM2-24L-27-31M2-24L-31-13",
    "M9-3C4 5 0 16-3 31-8 25-15 22-24 24-20 17-22 10-28 6-21 6-15 4-13-1-6-3 2-4 9-3zM1 15L-24 24M1 15L-28 6",
  ],
  longe: [
    "M15-6C18-17 20-28 17-42 12-34 6-31-1-31 3-23 4-15 1-6 6-6 10-6 15-6z",
    "M15-6C20 3 22 13 21 25 16 19 10 16 4 16 7 8 6 1 1-5 6-6 10-6 15-6z",
  ],
};

/** Dragão de perfil. Com `bate`, as asas se movem sem depender de script. */
export function dragao(classe = "", bate = true) {
  const asa = (lado) =>
    `<path class="asa ${lado}" d="${ASA[lado][0]}">` +
    (bate
      ? `<animate attributeName="d" dur="1.5s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".5 0 .5 1;.5 0 .5 1" values="${ASA[lado][0]};${ASA[lado][1]};${ASA[lado][0]}"/>`
      : "") +
    "</path>";
  return `<g class="dragao ${classe}">${asa("longe")}<path class="couro" d="${CORPO}"/><circle class="olho" cx="31.5" cy="-15.5" r="1.3"/>${asa("perto")}</g>`;
}

const RAD = Math.PI / 180;
const polar = (graus, d) => `${n(Math.sin(graus * RAD) * d)} ${n(-Math.cos(graus * RAD) * d)}`;

/** Rosa dos ventos centrada em (0, 0). Os ventos são as tecnologias do dia a dia. */
export function rosa(raio, ventos, { escrever, emVolta }) {
  let claro = "";
  let escuro = "";
  let marcas = "";
  for (const [inicio, longo, curto] of [
    [22.5, 0.56, 0.2],
    [45, 0.74, 0.24],
    [0, 1, 0.26],
  ]) {
    for (let g = inicio; g < 360; g += inicio === 22.5 ? 45 : 90) {
      escuro += `M0 0L${polar(g, raio * longo)}L${polar(g + 22.5, raio * curto)}z`;
      claro += `M0 0L${polar(g, raio * longo)}L${polar(g - 22.5, raio * curto)}z`;
    }
  }
  for (let g = 0; g < 360; g += 5)
    marcas += `M${polar(g, raio * (g % 45 ? (g % 15 ? 1.13 : 1.1) : 1.06))}L${polar(g, raio * 1.17)}`;
  const letra = raio * 0.36;
  const cardeais = [
    ["N", 0],
    ["L", 90],
    ["S", 180],
    ["O", 270],
  ]
    .map(([t, g]) =>
      escrever(t, {
        x: Math.sin(g * RAD) * raio * 1.41,
        y: -Math.cos(g * RAD) * raio * 1.41 + letra * 0.32,
        corpo: letra,
        fonte: "romana",
        ancora: "meio",
      }),
    )
    .join("");
  return (
    `<circle class="aro" r="${n(raio * 1.17)}"/><circle class="aro" r="${n(raio * 1.04)}"/><path class="aro" d="${marcas}"/>` +
    `<path class="pelo-claro" d="${claro}"/><path class="pelo-escuro" d="${escuro}"/><circle class="pelo-escuro" r="${n(raio * 0.09)}"/><g class="escala">${cardeais}` +
    `<g class="gira">${emVolta(ventos, raio * 1.72, raio * 0.37)}</g></g><circle class="aro" r="${n(raio * 2.08)}"/>`
  );
}
