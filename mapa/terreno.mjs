// Transforma o calendário de contribuições em relevo e extrai dele o litoral.

/** Sorteio com semente: o mesmo dia gera sempre o mesmo desenho. */
export function sorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valor(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}

const suave = (t) => t * t * (3 - 2 * t);

/** Ruído em várias escalas, de -1 a 1. É ele que recorta o litoral. */
export function ruido(x, y, oitavas = 4) {
  let soma = 0;
  let peso = 1;
  let total = 0;
  for (let o = 0; o < oitavas; o++) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = suave(x - xi);
    const v = suave(y - yi);
    const cima = valor(xi, yi) * (1 - u) + valor(xi + 1, yi) * u;
    const baixo = valor(xi, yi + 1) * (1 - u) + valor(xi + 1, yi + 1) * u;
    soma += (cima * (1 - v) + baixo * v) * peso;
    total += peso;
    peso *= 0.5;
    x = x * 2 + 17.3;
    y = y * 2 + 9.1;
  }
  return soma / total;
}

/** Entorta o plano para nada ficar alinhado em fileiras de calendário. */
export function entortar(x, y, [ox, oy]) {
  const mx = x + ox;
  const my = y + oy;
  return [x + 15 * ruido(mx / 70, my / 70, 3), y + 24 * ruido(mx / 88 + 91, my / 88 + 37, 3)];
}

/**
 * Campo de altura numa grade. Cada ponto de terra (um dia com contribuição)
 * soma uma elevação em volta dele; onde passa de zero, é terra firme.
 */
export function relevo({ x, y, largura, altura, passo, pontos, alcance, origem }) {
  const colunas = Math.ceil(largura / passo) + 1;
  const linhas = Math.ceil(altura / passo) + 1;
  const campo = new Float32Array(colunas * linhas);
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < colunas; c++) {
      const px = x + c * passo;
      const py = y + l * passo;
      const [tx, ty] = entortar(px, py, origem);
      let mar = 1;
      for (const p of pontos) {
        const dx = (tx - p.x) / alcance;
        const dy = (ty - p.y) / alcance;
        const d = dx * dx + dy * dy;
        if (d < 9) mar *= 1 - p.forca * Math.exp(-d / 2);
      }
      campo[l * colunas + c] = 1 - mar - 0.46 + 0.3 * ruido((px + origem[0]) / 30, (py + origem[1]) / 30, 5);
    }
  }
  return { campo, colunas, linhas, passo, x, y };
}

/** Distância de cada célula de mar até a costa (positiva no mar, zero em terra). */
export function distanciaDaCosta(grade) {
  const { campo, colunas, linhas, passo } = grade;
  const d = Float32Array.from(campo, (v) => (v > 0 ? 0 : 1e6));
  const diagonal = Math.SQRT2;
  const relaxa = (i, j, custo) => {
    if (d[j] + custo < d[i]) d[i] = d[j] + custo;
  };
  for (let l = 0; l < linhas; l++)
    for (let c = 0; c < colunas; c++) {
      const i = l * colunas + c;
      if (c) relaxa(i, i - 1, 1);
      if (l) relaxa(i, i - colunas, 1);
      if (l && c) relaxa(i, i - colunas - 1, diagonal);
      if (l && c < colunas - 1) relaxa(i, i - colunas + 1, diagonal);
    }
  for (let l = linhas - 1; l >= 0; l--)
    for (let c = colunas - 1; c >= 0; c--) {
      const i = l * colunas + c;
      if (c < colunas - 1) relaxa(i, i + 1, 1);
      if (l < linhas - 1) relaxa(i, i + colunas, 1);
      if (l < linhas - 1 && c < colunas - 1) relaxa(i, i + colunas + 1, diagonal);
      if (l < linhas - 1 && c) relaxa(i, i + colunas - 1, diagonal);
    }
  return { ...grade, campo: d.map((v) => v * passo) };
}

/** Marching squares: devolve as curvas onde o campo cruza o nível pedido. */
export function curvas({ campo, colunas, linhas, passo, x, y }, nivel) {
  const em = (c, l) => (c < 0 || l < 0 || c >= colunas || l >= linhas ? -1e3 : campo[l * colunas + c] - nivel);
  const trechos = new Map();
  const corte = (c1, l1, c2, l2) => {
    const a = em(c1, l1);
    const b = em(c2, l2);
    const t = a / (a - b);
    const limitado = Math.min(1, Math.max(0, t));
    return {
      chave: `${Math.min(c1, c2)},${Math.min(l1, l2)},${c1 === c2 ? "v" : "h"}`,
      x: x + (c1 + (c2 - c1) * limitado) * passo,
      y: y + (l1 + (l2 - l1) * limitado) * passo,
    };
  };
  const liga = (a, b) => trechos.set(a.chave, { ponto: a, proximo: b });
  for (let l = -1; l < linhas; l++)
    for (let c = -1; c < colunas; c++) {
      const caso =
        (em(c, l) > 0 ? 8 : 0) | (em(c + 1, l) > 0 ? 4 : 0) | (em(c + 1, l + 1) > 0 ? 2 : 0) | (em(c, l + 1) > 0 ? 1 : 0);
      if (caso === 0 || caso === 15) continue;
      const n = () => corte(c, l, c + 1, l);
      const s = () => corte(c, l + 1, c + 1, l + 1);
      const o = () => corte(c, l, c, l + 1);
      const e = () => corte(c + 1, l, c + 1, l + 1);
      // Terra sempre à direita do sentido do traço, para os trechos se encadearem.
      switch (caso) {
        case 1:
          liga(o(), s());
          break;
        case 2:
          liga(s(), e());
          break;
        case 3:
          liga(o(), e());
          break;
        case 4:
          liga(e(), n());
          break;
        case 5:
          liga(o(), n());
          liga(e(), s());
          break;
        case 6:
          liga(s(), n());
          break;
        case 7:
          liga(o(), n());
          break;
        case 8:
          liga(n(), o());
          break;
        case 9:
          liga(n(), s());
          break;
        case 10:
          liga(n(), e());
          liga(s(), o());
          break;
        case 11:
          liga(n(), e());
          break;
        case 12:
          liga(e(), o());
          break;
        case 13:
          liga(e(), s());
          break;
        case 14:
          liga(s(), o());
          break;
      }
    }
  const voltas = [];
  while (trechos.size) {
    const [inicio] = trechos.keys();
    const volta = [];
    let chave = inicio;
    while (trechos.has(chave)) {
      const { ponto, proximo } = trechos.get(chave);
      trechos.delete(chave);
      volta.push([ponto.x, ponto.y]);
      chave = proximo.chave;
    }
    voltas.push(volta);
  }
  return voltas;
}

/** Área com sinal: positiva para ilhas, negativa para lagos. */
export const area = (volta) =>
  volta.reduce((s, [x, y], i) => {
    const [u, v] = volta[(i + 1) % volta.length];
    return s + x * v - u * y;
  }, 0) / 2;
