// Acha água livre: por onde o navio passa e onde cabem os nomes.

/** Grade de ocupação: guarda o peso do que já foi desenhado em cada pedaço do papel. */
export function ocupacao({ x, y, largura, altura }, celula) {
  const colunas = Math.ceil(largura / celula);
  const linhas = Math.ceil(altura / celula);
  const cheio = new Uint8Array(colunas * linhas);
  const cada = (x1, y1, x2, y2, acao) => {
    const c1 = Math.max(0, Math.floor((x1 - x) / celula));
    const c2 = Math.min(colunas - 1, Math.floor((x2 - x) / celula));
    const l1 = Math.max(0, Math.floor((y1 - y) / celula));
    const l2 = Math.min(linhas - 1, Math.floor((y2 - y) / celula));
    for (let l = l1; l <= l2; l++) for (let c = c1; c <= c2; c++) acao(l * colunas + c);
  };
  return {
    x,
    y,
    celula,
    colunas,
    linhas,
    cheio,
    marcar: (x1, y1, x2, y2, peso) =>
      cada(x1, y1, x2, y2, (i) => {
        if (cheio[i] < peso) cheio[i] = peso;
      }),
    conflito: (x1, y1, x2, y2) => {
      let soma = 0;
      cada(x1, y1, x2, y2, (i) => {
        soma += cheio[i];
      });
      return soma;
    },
  };
}

/** Folga de cada célula livre até a ocupada mais próxima (em células). */
export function folga({ colunas, linhas, cheio }) {
  const d = Float32Array.from(cheio, (v) => (v ? 0 : 1e6));
  const passa = (de, ate, inc, vizinhos) => {
    for (let i = de; i !== ate; i += inc) {
      const c = i % colunas;
      const l = (i / colunas) | 0;
      for (const [dc, dl, custo] of vizinhos) {
        const cc = c + dc;
        const ll = l + dl;
        const v = cc < 0 || ll < 0 || cc >= colunas || ll >= linhas ? 0 : d[ll * colunas + cc];
        if (v + custo < d[i]) d[i] = v + custo;
      }
    }
  };
  passa(0, d.length, 1, [
    [-1, 0, 1],
    [0, -1, 1],
    [-1, -1, 1.414],
    [1, -1, 1.414],
  ]);
  passa(d.length - 1, -1, -1, [
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
  ]);
  return d;
}

/**
 * Menor caminho por água até chegar perto do destino, preferindo mar aberto (Dijkstra com fila em baldes).
 * Se o destino estiver cercado, vai até a água livre mais próxima dele.
 */
export function navegar(grade, inicio, [fx, fy], perto) {
  const { colunas, linhas, celula, x, y } = grade;
  const d = folga(grade);
  const celulaDe = ([px, py]) =>
    Math.min(linhas - 1, Math.max(0, Math.floor((py - y) / celula))) * colunas +
    Math.min(colunas - 1, Math.max(0, Math.floor((px - x) / celula)));
  const centro = (i) => [x + ((i % colunas) + 0.5) * celula, y + (((i / colunas) | 0) + 0.5) * celula];
  const origem = celulaDe(inicio);
  let destino = origem;
  let melhor = Infinity;
  const custo = new Float32Array(d.length).fill(Infinity);
  const anterior = new Int32Array(d.length).fill(-1);
  const baldes = [[origem]];
  custo[origem] = 0;
  for (let b = 0; b < baldes.length; b++)
    for (const i of baldes[b] ?? []) {
      if (Math.floor(custo[i]) !== b) continue;
      const [cx, cy] = centro(i);
      const falta = Math.hypot(cx - fx, cy - fy);
      if (falta * 2 + custo[i] < melhor) {
        melhor = falta * 2 + custo[i];
        destino = i;
      }
      if (falta < perto) {
        destino = i;
        baldes.length = 0;
        break;
      }
      const c = i % colunas;
      const l = (i / colunas) | 0;
      for (let dl = -1; dl <= 1; dl++)
        for (let dc = -1; dc <= 1; dc++) {
          const cc = c + dc;
          const ll = l + dl;
          const j = ll * colunas + cc;
          if (cc < 0 || ll < 0 || cc >= colunas || ll >= linhas || grade.cheio[j]) continue;
          const novo = custo[i] + Math.hypot(dc, dl) * (1 + 26 / (1 + d[j]) ** 1.5);
          if (novo < custo[j]) {
            custo[j] = novo;
            anterior[j] = i;
            (baldes[Math.floor(novo)] ??= []).push(j);
          }
        }
    }
  const pontos = [];
  for (let i = destino; i !== -1; i = anterior[i]) pontos.push(centro(i));
  return pontos.reverse();
}

/** Tira o serrilhado do caminho e devolve uma curva de Bézier. */
export function curvaSuave(pontos, amostra = 5) {
  let p = pontos.filter((_, i) => i % amostra === 0 || i === pontos.length - 1);
  for (let v = 0; v < 2; v++)
    p = p.map((q, i) =>
      i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q,
    );
  const f = (v) => +v.toFixed(1);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)];
    const b = p[i];
    const c = p[i + 1];
    const e = p[Math.min(p.length - 1, i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return { d, pontos: p };
}
