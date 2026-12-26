// Full stack em corte: cada camada do terreno é uma camada do sistema.

import { caneta } from "./letras.mjs";
import { ocupacao } from "./rota.mjs";
import { colina, FIXOS, linha, montanha, vulcao } from "./simbolos.mjs";
import { estilo } from "./temas.mjs";
import { ruido, sorteio } from "./terreno.mjs";

const n = (v) => +v.toFixed(1);

const FORMATOS = {
  largo: {
    largura: 1280,
    altura: 632,
    quadro: [24, 24, 1256, 608],
    letra: 1,
    solo: 188,
    camadas: [106, 94, 106, 114],
    texto: [66, 730],
    vulcao: 1062,
    castelo: 846,
    fossil: 1186,
    serra: [300, 700],
    nuvens: [
      [430, 62, 1],
      [742, 84, 0.8],
      [905, 56, 0.65],
    ],
  },
  celular: {
    largura: 760,
    altura: 1040,
    quadro: [20, 20, 740, 1020],
    letra: 1.36,
    solo: 206,
    camadas: [204, 196, 200, 214],
    texto: [58, 400],
    vulcao: 640,
    castelo: 478,
    fossil: 0,
    serra: [180, 408],
    nuvens: [
      [330, 64, 0.9],
      [505, 92, 0.7],
    ],
  },
};

export function desenharCorte(config, formato, temas) {
  const F = FORMATOS[formato];
  const [x1, y1, x2, y2] = F.quadro;
  const L = F.letra;
  const pena = caneta();
  const sorte = sorteio(77);
  const praia = x1 + (formato === "largo" ? 180 : 138);
  const fundos = F.camadas.reduce((a, h) => [...a, a.at(-1) + h], [F.solo]);

  // Os limites entre as camadas ondulam e sobem perto do vulcão, empurrados pelo magma.
  const limite = (k, x) => {
    const domo = 24 * Math.exp(-(((x - F.vulcao) / 100) ** 2)) * (k ? 1 : 0.4);
    const mergulho = k ? 0 : 27 * Math.max(0, (praia - x) / (praia - x1)) ** 1.4;
    return fundos[k] + (k ? 15 : 7) * ruido(x / 150 + k * 7.3, k * 3.1, 3) - domo + mergulho;
  };
  const curva = (k, de = x1, ate = x2, passo = 10) => {
    const p = [];
    for (let x = de; x < ate; x += passo) p.push([x, limite(k, x)]);
    p.push([ate, limite(k, ate)]);
    return p;
  };
  const ocupado = ocupacao({ x: 0, y: 0, largura: F.largura, altura: F.altura }, 4);

  // Textos primeiro: a textura das rochas respeita o espaço deles.
  const textos = config.camadas
    .map(({ nome, itens }, k) => {
      const corpo = 28 * L;
      const titulo = 35 * L;
      const tx = F.texto[0];
      const linhas = [""];
      const largura = Math.min(F.texto[1], k === 2 ? F.castelo - 76 - tx : Infinity); // a sala do tesouro fica nessa camada
      itens.forEach((item, i) => {
        const parte = item + (i < itens.length - 1 ? "," : "");
        const junto = linhas.at(-1) ? `${linhas.at(-1)} ${parte}` : parte;
        if (pena.medir(junto, "italica", corpo) <= largura) linhas[linhas.length - 1] = junto;
        else linhas.push(parte);
      });
      const alto = titulo * 0.7 + linhas.length * corpo * 1.16;
      const meio = (limite(k, tx + 120) + (k < 3 ? limite(k + 1, tx + 120) : y2)) / 2;
      let y = meio - alto / 2 + titulo * 0.7 + (k ? 0 : 9);
      const maior = Math.max(pena.medir(nome, "romana", titulo), ...linhas.map((l) => pena.medir(l, "italica", corpo)));
      ocupado.marcar(x1, y - titulo * 0.8, tx + maior + 14, y + linhas.length * corpo * 1.16 + 8, 1);
      return (
        `<g class="titulo">${pena.escrever(nome, { x: tx, y, corpo: titulo, fonte: "romana" })}</g><g class="escala">` +
        linhas.map((l) => pena.escrever(l, { x: tx, y: (y += corpo * 1.16), corpo })).join("") +
        "</g>"
      );
    })
    .join("");

  // Chaminé do vulcão: do magma até a cratera
  const vx = F.vulcao;
  const base = limite(0, vx) + 6;
  const altura = 112;
  const cratera = base - altura;
  const desvio = (y) => 11 * ruido(y / 60, 4.2, 2) * Math.min(1, Math.max(0, (y - cratera) / 90));
  const meiaLargura = (y) => 7 + 10 * Math.max(0, (y - base) / (y2 - base)) ** 1.4;
  const chamine = [];
  const eixo = [];
  for (let y = y2; y > cratera + 3; y -= 12) {
    chamine.push([vx + desvio(y) - meiaLargura(y) - sorte() * 3, y]);
    eixo.push([vx + desvio(y), y]);
  }
  for (let y = cratera + 3 + ((y2 - cratera - 3) % 12); y <= y2; y += 12)
    chamine.push([vx + desvio(y) + meiaLargura(y) + sorte() * 3, y]);
  const camara = (r) =>
    `M${vx - 175 * r} ${y2}C${vx - 150 * r} ${n(y2 - 44 * r)} ${vx - 60 * r} ${n(y2 - 66 * r)} ${vx} ${n(y2 - 62 * r)}S${vx + 140 * r} ${n(y2 - 50 * r)} ${vx + 178 * r} ${y2}z`;
  const veio = (y, lado, comprimento) =>
    `M${n(vx + desvio(y) + lado * 5)} ${y}q${lado * comprimento * 0.5} -4 ${lado * comprimento} -${n(comprimento * 0.42)}q${-lado * comprimento * 0.4} ${n(comprimento * 0.42)} ${-lado * comprimento} ${n(comprimento * 0.42 + 13)}z`;
  // Contorno embaixo e recheio por cima, para os veios se fundirem com a chaminé
  const fogo = `<g id="fogo"><path d="${linha(chamine, true)}"/><path d="${veio(n(fundos[1] + 48 * L), 1, 58)}"/><path d="${veio(n(fundos[2] + 62 * L), -1, 50)}"/></g>`;
  const magma = `<use href="#fogo" class="magma"/><use href="#fogo" class="magma recheio"/><path class="magma" style="fill:url(#magma)" d="${camara(1)}"/>`;
  ocupado.marcar(vx - 34, base, vx + 34, y2, 1);
  ocupado.marcar(vx - 180, y2 - 68, vx + 180, y2, 1);

  // Masmorra: do castelo ao tesouro, passando por todas as camadas do meio
  const cx = F.castelo;
  const solo = limite(0, cx);
  const sala = [cx + 34, (limite(2, cx) + limite(3, cx)) / 2 + 2];
  const alturaSala = 40;
  const degraus = (xa, ya, xb, yb, q) =>
    Array.from({ length: q * 2 }, (_, i) => [
      xa + ((xb - xa) * Math.ceil((i + 1) / 2)) / q,
      ya + ((yb - ya) * Math.floor((i + 1) / 2)) / q,
    ]);
  const meio1 = (limite(0, cx) + limite(1, cx)) / 2;
  const meio2 = (limite(1, cx) + limite(2, cx)) / 2;
  const caminho = linha([
    [cx, solo - 2],
    [cx, meio1 - 12],
    ...degraus(cx, meio1 - 12, cx + 62, meio1 + 34, 5),
    [cx + 62, meio2 - 12],
    ...degraus(cx + 62, meio2 - 12, cx - 8, meio2 + 36, 5),
    [cx - 8, sala[1] - 4],
  ]);
  const parede = (folga) => {
    const p = [];
    for (let g = 0; g < 360; g += 12) {
      const a = (g * Math.PI) / 180;
      const raio = 1 + 0.1 * ruido(g / 40, 9.7, 2);
      p.push([sala[0] + Math.cos(a) * (92 + folga) * raio, sala[1] + Math.sin(a) * (alturaSala + folga) * raio]);
    }
    return linha(p, true);
  };
  ocupado.marcar(cx - 24, solo, cx + 80, sala[1], 1);
  ocupado.marcar(sala[0] - 104, sala[1] - alturaSala - 10, sala[0] + 104, sala[1] + alturaSala + 10, 1);
  const chao = sala[1] + alturaSala * 0.62;
  let moedas = "";
  for (let i = 0; i < 46; i++) {
    const u = (sorte() + sorte() + sorte()) / 1.5 - 1;
    const h = 11 * (1 - u * u);
    moedas += `M${n(sala[0] + 22 + u * 62)} ${n(chao + 6 - sorte() * h)}h.1`;
  }
  const tochas = [
    [cx + 62, meio2 - 30],
    [cx - 8, meio2 + 54 * Math.sqrt(L)],
  ]
    .map(
      ([x, y]) =>
        `<circle class="tocha" cx="${n(x)}" cy="${n(y)}" r="15" fill="url(#brilho)"/><circle class="chama" cx="${n(x)}" cy="${n(y)}" r="2.6"/>`,
    )
    .join("");
  const masmorra =
    `<path class="tunel-borda" d="${caminho}"/><path class="caverna" d="${parede(0)}"/><path class="tunel" d="${caminho}"/>` +
    `<ellipse cx="${n(sala[0] + 22)}" cy="${n(chao - 4)}" rx="70" ry="26" fill="url(#brilho)" opacity=".8"/>` +
    `<use href="#dorminhoco" transform="translate(${n(sala[0] + 22)} ${n(chao)}) scale(1.16)"/><path class="moedas" d="${moedas}"/><use href="#bau" transform="translate(${n(sala[0] - 50)} ${n(chao + 6)})"/>${tochas}`;

  // Fóssil e cristais
  const [fx, fy] = [F.fossil, (limite(1, F.fossil) + limite(2, F.fossil)) / 2 + 6];
  const espiral = [];
  const costelas = [];
  const raio = (t) => 2.4 * Math.exp(0.178 * t);
  for (let t = 0; t <= 15.6; t += 0.3) espiral.push([fx + Math.cos(t) * raio(t), fy + Math.sin(t) * raio(t)]);
  for (let t = 8; t <= 15.5; t += 0.36)
    costelas.push(
      `M${n(fx + Math.cos(t) * raio(t))} ${n(fy + Math.sin(t) * raio(t))}L${n(fx + Math.cos(t - 0.12) * raio(t - 5.4))} ${n(fy + Math.sin(t - 0.12) * raio(t - 5.4))}`,
    );
  const fossil = fx ? `<path class="osso" d="${linha(espiral)}${costelas.join("")}"/>` : "";
  if (fx) ocupado.marcar(fx - 46, fy - 42, fx + 46, fy + 42, 1);
  const cristal = (x, y, graus, comprimento, l) =>
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${graus})"><path class="cristal" d="M${-l} 0V${-comprimento * 0.76}L0 ${-comprimento}L${l} ${-comprimento * 0.76}V0z"/><path class="faceta" d="M${-l * 0.2} 0V${n(-comprimento * 0.8)}L0 ${-comprimento}"/></g>`;
  const geodo = (x, y, e = 1) => {
    ocupado.marcar(x - 40 * e, y - 50 * e, x + 40 * e, y + 6, 1);
    return [
      [-15, -34, 28, 5],
      [14, 30, 32, 5.5],
      [-5, -10, 44, 6.5],
      [6, 12, 36, 5.5],
      [0, 0, 24, 6],
    ]
      .map(([dx, g, c, l]) => cristal(x + dx * e, y, g, c * e, l * e))
      .join("");
  };
  const cristais = formato === "largo" ? geodo(806, y2) + geodo(622, y2, 0.72) : geodo(404, y2, 1.1);

  // Textura de cada rocha
  const trechos = (k, dy, passo, quebra) => {
    // linha paralela à camada, interrompida onde há desenho
    let d = "";
    let solta = true;
    let espera = 0;
    for (let x = x1 + 12; x <= x2; x += passo) {
      const y = limite(k, x) + dy;
      const teto = k < 3 ? limite(k + 1, x) - 7 : y2 - 5;
      if (y > teto || ocupado.conflito(x - 5, y - 5, x + 5, y + 5) || quebra?.(x)) {
        if (!solta && !quebra) espera = Math.floor(sorte() * 5);
        solta = true;
        continue;
      }
      if (espera-- > 0) continue;
      d += solta ? `M${n(x)} ${n(y)}` : `L${n(x)} ${n(y)}`;
      solta = false;
    }
    return d;
  };
  const texturas = ["", "", "", ""];
  for (let dy = 14; dy < 220; dy += 13) texturas[0] += trechos(0, dy, 9, () => sorte() < 0.42);
  for (let dy = 18, f = 0; dy < 230; dy += 18, f++) {
    texturas[1] += trechos(1, dy, 12);
    for (let x = x1 + 20 + (f % 2) * 27; x < x2; x += 54) {
      const a = limite(1, x) + dy - 18;
      const b = a + 18;
      if (b < limite(2, x) - 7 && a > limite(1, x) - 1 && !ocupado.conflito(x - 5, a, x + 5, b + 9))
        texturas[1] += `M${n(x)} ${n(a + (f ? 0 : 3))}V${n(b)}`;
    }
  }
  for (let dy = 13; dy < 230; dy += 12) texturas[2] += trechos(2, dy, 14);
  for (let t = 0; t < 620; t++) {
    const x = x1 + 14 + sorte() * (x2 - x1 - 28);
    const y = limite(3, x) + 12 + sorte() * (y2 - limite(3, x) - 20);
    const a = sorte() * 6.28;
    const c = 4.5;
    if (ocupado.conflito(x - 13, y - 11, x + 13, y + 11)) continue;
    ocupado.marcar(x - 7, y - 6, x + 7, y + 6, 1);
    texturas[3] += `M${n(x + Math.cos(a) * c)} ${n(y + Math.sin(a) * c)}L${n(x)} ${n(y)}L${n(x + Math.cos(a + 1.9) * c)} ${n(y + Math.sin(a + 1.9) * c)}`;
  }
  const rochas = [0, 1, 2, 3]
    .map((k) => `<path class="rocha r${k}" d="${linha(curva(k))}V${y2}H${x1}z"/><path class="veios v${k}" d="${texturas[k]}"/>`)
    .join("");

  // Superfície: serra, bosques, castelo e o mar com o navio que saiu do mapa
  const chaoEm = (x) => limite(0, x) + 2;
  const [s1, s2] = F.serra;
  const serra = [];
  for (let i = 0; i < 11; i++) {
    const x = s1 + ((s2 - s1) * (i + 0.5)) / 11 + (sorte() - 0.5) * 20;
    const h = 26 + 46 * Math.sin(((i + 0.5) / 11) * Math.PI) * (0.65 + sorte() * 0.5);
    serra.push([h, x]);
  }
  const relevo =
    serra
      .sort((a, b) => b[0] - a[0])
      .map(([h, x]) => montanha(x, chaoEm(x) + 3, h, sorte, { neve: h > 54 }))
      .join("") +
    colina(s2 + 46, chaoEm(s2 + 46) + 2, 19, sorte) +
    colina(s1 - 30, chaoEm(s1 - 30) + 2, 17, sorte);
  let mata = "";
  let raizes = "";
  for (let x = praia + 26; x < x2 - 8; x += 13 + sorte() * 26) {
    if (Math.abs(x - vx) < 92 || Math.abs(x - cx) < 40 || (x > s1 + 24 && x < s2 - 24 && sorte() < 0.6)) continue;
    mata += `<use href="#${sorte() < 0.6 ? "pinho" : "copado"}" x="${n(x)}" y="${n(chaoEm(x) + 1)}"/>`;
    raizes += `M${n(x)} ${n(chaoEm(x))}q-1 5-5 9M${n(x)} ${n(chaoEm(x))}q1 6 4 11`;
  }
  const nivel = F.solo + 6;
  const leito = curva(0, x1, praia, 10).reverse();
  const lamina = `${linha([[x1, nivel], [praia - 6, nivel], ...leito.filter(([, y]) => y > nivel)], true)}`;
  const navio = `<g class="nada"><use href="#navio" transform="translate(${n(x1 + (praia - x1) * 0.46)} ${nivel - 2}) scale(${formato === "largo" ? 1.5 : 1.35})"/></g>`;
  const ceu = Array.from({ length: formato === "largo" ? 34 : 22 }, () => [
    x1 + 20 + sorte() * (x2 - x1 - 40),
    y1 + 12 + sorte() * (F.solo - y1 - 84),
  ])
    .map(
      ([x, y], i) =>
        `<circle class="estrela" cx="${n(x)}" cy="${n(y)}" r="${n(0.8 + sorte() * 1.2)}" style="animation-delay:${n(-i * 0.6)}s"/>`,
    )
    .join("");
  const nuvens = F.nuvens
    .map(
      ([x, y, e], i) =>
        `<g class="nuvem" style="animation-delay:${-i * 9}s"><use href="#nuvem" transform="translate(${x} ${y}) scale(${e})"/></g>`,
    )
    .join("");
  const lua = `<path class="lua" d="M${n(x1 + (x2 - x1) * 0.16)} ${y1 + 26}a21 21 0 1 0 19 30a17 17 0 1 1-19-30z"/>`;

  const subida = linha([...eixo, [vx, cratera]]);
  const brasas = Array.from(
    { length: 7 },
    (_, i) =>
      `<circle class="nucleo" r="${n(2 + sorte() * 2)}"><animateMotion dur="${n(5 + sorte() * 3)}s" begin="${n(-i * 1.1)}s" repeatCount="indefinite" path="${subida}"/></circle>`,
  ).join("");
  const faiscas = Array.from(
    { length: 8 },
    (_, i) =>
      `<circle class="faisca" cx="${n(vx + (sorte() - 0.5) * 28)}" cy="${n(cratera)}" r="${n(1.6 + sorte() * 1.8)}" style="--dx:${n((sorte() - 0.5) * 60)}px;animation-delay:${n(i * 0.45)}s"/>`,
  ).join("");

  let regua = "";
  for (let y = F.solo, i = 0; y < y2; y += 23, i++) if (i % 2 === 0) regua += `M${x1} ${n(y)}h9V${n(Math.min(y2, y + 23))}h-9z`;
  const resumo = config.camadas.map(({ nome, itens }) => `${nome}: ${itens.join(", ")}`).join(". ");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${F.largura} ${F.altura}" width="${F.largura}" height="${F.altura}" role="img" aria-labelledby="t"><title id="t">${resumo}</title><style>${estilo(...temas)}</style><defs>${FIXOS}` +
    `<linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop class="mar-b"/><stop class="mar-a" offset="1"/></linearGradient>` +
    `<linearGradient id="relevo" x1="0" y1="0" x2="0" y2="1"><stop class="alto-a"/><stop class="alto-b" offset="1"/></linearGradient>` +
    `<radialGradient id="magma" gradientUnits="userSpaceOnUse" cx="${vx}" cy="${y2 + 20}" r="150"><stop stop-color="#fff1c9"/><stop offset=".35" stop-color="#ffc071"/><stop class="brilho-c" offset="1"/></radialGradient><radialGradient id="brilho"><stop class="brilho-a"/><stop class="brilho-b" offset="1"/></radialGradient>` +
    `<clipPath id="quadro"><path d="M${x1} ${y1}H${x2}V${y2}H${x1}z"/></clipPath>${fogo}${pena.definicoes()}</defs>` +
    `<rect class="papel" width="${F.largura}" height="${F.altura}" rx="12"/><g clip-path="url(#quadro)"><rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${F.solo + 60 - y1}" fill="url(#ceu)"/>${ceu}${lua}${nuvens}` +
    `<circle class="calor" cx="${vx}" cy="${n(cratera)}" r="100" fill="url(#brilho)"/>${relevo}${vulcao(vx, base, altura, sorteio(5), { lava: false })}${rochas}<path class="raizes" d="${raizes}"/><path class="lamina" d="${lamina}"/>${mata}` +
    `<circle class="calor" cx="${vx}" cy="${y2}" r="210" fill="url(#brilho)"/>${magma}${faiscas}<g class="vai">${brasas}</g>${masmorra}<use href="#cidade" transform="translate(${n(cx)} ${n(solo + 3)}) scale(1.55)"/>${fossil}${cristais}${navio}${textos}</g>` +
    `<path class="linha" d="M${x1} ${y1}H${x2}V${y2}H${x1}zM${x1 + 9} ${F.solo}V${y2}"/><path class="escala" d="${regua}"/></svg>`
  );
}
