// Monta o mapa: do calendário de contribuições ao SVG.

import { caneta } from "./letras.mjs";
import { curvaSuave, navegar, ocupacao } from "./rota.mjs";
import { colina, costa, dragao, FIXOS, montanha, rosa, vulcao } from "./simbolos.mjs";
import { estilo } from "./temas.mjs";
import { area, curvas, distanciaDaCosta, entortar, relevo, sorteio } from "./terreno.mjs";

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const n = (v) => +v.toFixed(1);
const diaDesde1970 = (data) => Date.parse(data) / 864e5;
const mesDe = (data) => MESES[+data.slice(5, 7) - 1];

// Um quadro mostra um trecho do ano. No celular o ano vira dois quadros, um embaixo do outro.
const FORMATOS = {
  largo: {
    largura: 1280,
    altura: 742,
    letra: 1,
    linha: 49,
    legenda: 704,
    titulo: [58, 122, 104],
    rosa: [1126, 140, 49],
    partida: [690, 92],
    quadros: [{ x: 24, y: 24, largura: 1232, altura: 612, topo: 226, margem: [1, 5.4] }],
  },
  celular: {
    largura: 760,
    altura: 1240,
    letra: 1.32,
    linha: 46,
    titulo: [48, 116, 100],
    rosa: [644, 748, 38],
    partida: [60, 726],
    quadros: [
      { x: 20, y: 20, largura: 720, altura: 580, topo: 200, margem: [1, 1] },
      { x: 20, y: 654, largura: 720, altura: 528, topo: 810, margem: [1, 6.2] },
    ],
  },
};

export function desenharMapa(calendario, config, formato, temas) {
  const F = FORMATOS[formato];
  const pena = caneta();
  const semanas = calendario.weeks;
  const porQuadro = Math.ceil(semanas.length / F.quadros.length);
  const semanaInicial = Math.floor((diaDesde1970(semanas[0].contributionDays[0].date) + 4) / 7);

  const quadros = F.quadros.map((q, i) => {
    const de = i * porQuadro;
    const ate = Math.min(semanas.length, de + porQuadro);
    const passo = q.largura / (ate - de + q.margem[0] + q.margem[1]);
    // O ruído acompanha a data, não a tela: a geografia se mantém enquanto o ano anda.
    return {
      ...q,
      i,
      de,
      ate,
      passo,
      inicio: q.x + passo * q.margem[0],
      origem: [(semanaInicial + de) * passo, -q.topo],
      fimX: q.x + q.largura,
      fimY: q.y + q.altura,
    };
  });

  const dias = semanas.flatMap((semana, s) =>
    semana.contributionDays.map((d) => {
      const q = quadros[Math.floor(s / porQuadro)];
      const r = sorteio(diaDesde1970(d.date) + 11);
      const centro = [
        q.inicio + (s - q.de + 0.5) * q.passo + (r() - 0.5) * 8,
        q.topo + (d.weekday + 0.5) * F.linha + (r() - 0.5) * 20,
      ];
      const [ex, ey] = entortar(...centro, q.origem);
      return { data: d.date, total: d.contributionCount, s, q, r, centro, x: 2 * centro[0] - ex, y: 2 * centro[1] - ey + 10 };
    }),
  );
  const ativos = dias.filter((d) => d.total);
  const hoje = dias.at(-1);
  const recorde = ativos.reduce((a, b) => (b.total > a.total ? b : a), hoje);
  const cidades = config.cidades.map((c) => ({ ...c, dia: dias.find((d) => d.data === c.data) })).filter((c) => c.dia);

  const papel = { x: 0, y: 0, largura: F.largura, altura: F.altura };
  const escrita = ocupacao(papel, 6); // o que atrapalha os nomes
  const agua = ocupacao(papel, 8); // o que atrapalha o navio
  const marcar = (x1, y1, x2, y2, peso) => {
    escrita.marcar(x1, y1, x2, y2, peso);
    agua.marcar(x1, y1, x2, y2, 1);
  };
  const bordas = [0, ...quadros.flatMap((q) => [q.y, q.fimY]), F.altura];
  for (let i = 0; i < bordas.length; i += 2) agua.marcar(0, bordas[i], F.largura, bordas[i + 1], 1);
  agua.marcar(0, 0, quadros[0].x, F.altura, 1);
  agua.marcar(quadros[0].fimX, 0, F.largura, F.altura, 1);

  const camadas = quadros.map((q) =>
    desenharTerra(
      q,
      ativos.filter((d) => d.q === q),
      cidades.filter((c) => c.dia.q === q && !c.dia.total),
      recorde,
      marcar,
      agua,
      F,
    ),
  );

  // Título e rosa dos ventos
  const [tx, ty, corpo] = F.titulo;
  const larguraTitulo = pena.medir(config.titulo, "romana", corpo);
  const titulo =
    pena.escrever(config.titulo, { x: tx, y: ty, corpo, fonte: "romana" }) +
    pena.escrever(config.subtitulo, {
      x: tx + 5,
      y: ty + corpo * 0.43,
      corpo: Math.min(corpo * 0.36, (1000 * (larguraTitulo - 8)) / pena.medir(config.subtitulo, "italica", 1000)),
    });
  marcar(tx - 20, ty - corpo, tx + larguraTitulo + 24, ty + corpo * 0.6, 60);
  const [rx, ry, raio] = F.rosa;
  const qr = quadros.at(-1);
  marcar(rx - raio * 2.1, ry - raio * 2.1, rx + raio * 2.1, ry + raio * 2.1, 60);
  let rumos = "";
  for (let g = 0; g < 360; g += 11.25) {
    const s = Math.sin((g * Math.PI) / 180);
    const c = -Math.cos((g * Math.PI) / 180);
    rumos += `M${n(rx + s * raio * 2.08)} ${n(ry + c * raio * 2.08)}L${n(rx + s * 1500)} ${n(ry + c * 1500)}`;
  }

  // Nomes: cada um testa várias posições e fica com a que menos atrapalha o resto.
  const L = F.letra;
  const rotulo = (linhas, opcoes, classe) => {
    const medidas = linhas.map((l) => ({
      ...l,
      corpo: l.corpo * L,
      largura: pena.medir(l.texto, l.fonte ?? "italica", l.corpo * L),
    }));
    const largura = Math.max(...medidas.map((l) => l.largura));
    const alto = medidas[0].corpo * 0.74;
    const baixo = medidas.slice(1).reduce((a, l) => a + l.corpo * 1.04, 0) + medidas.at(-1).corpo * 0.24;
    const melhor = opcoes
      .map((o) => {
        const x1 = o.ancora === "meio" ? o.x - largura / 2 : o.ancora === "fim" ? o.x - largura : o.x;
        const caixa = [x1, o.y - alto, x1 + largura, o.y + baixo];
        const dentro = quadros.some(
          (q) => caixa[0] > q.x + 6 && caixa[1] > q.y + 6 && caixa[2] < q.fimX - 6 && caixa[3] < q.fimY - 4,
        );
        return { ...o, caixa, custo: (o.custo ?? 0) + escrita.conflito(...caixa) + (dentro ? 0 : 1e4) };
      })
      .reduce((a, b) => (b.custo < a.custo ? b : a));
    marcar(...melhor.caixa, 40);
    let y = melhor.y;
    const texto = medidas
      .map((l, i) => {
        if (i) y += l.corpo * 1.04;
        return pena.escrever(l.texto, { x: melhor.x, y, corpo: l.corpo, fonte: l.fonte, ancora: melhor.ancora });
      })
      .join("");
    return { ...melhor, svg: `<g class="nome ${classe}"><g class="halo">${texto}</g>${texto}</g>` };
  };
  const ao = (x, y, dx, cima, baixo) => [
    { x: x + dx, y, ancora: "inicio" },
    { x: x - dx, y, ancora: "fim", custo: 3 },
    { x, y: y + baixo, ancora: "meio", custo: 4 },
    { x, y: y - cima, ancora: "meio", custo: 5 },
  ];
  const atraso = (d, extra = 0) => `style="animation-delay:${n(0.5 + (d.s / semanas.length) * 2.8 + extra)}s"`;

  const nomeRecorde = rotulo(
    [
      { texto: config.recorde, corpo: 33, fonte: "romana" },
      { texto: `recorde: ${recorde.total} em ${+recorde.data.slice(8)} de ${mesDe(recorde.data)}`, corpo: 23 },
    ],
    [-60, -30, 0, 30, 60]
      .map((dx) => ({ x: recorde.x + dx, y: recorde.y + 34 * L, ancora: "meio", custo: Math.abs(dx) / 10 }))
      .concat([
        { x: recorde.x + 92, y: recorde.y - 14, ancora: "inicio", custo: 12 },
        { x: recorde.x - 92, y: recorde.y - 14, ancora: "fim", custo: 12 },
      ]),
    "quente",
  );
  const povoados = cidades
    .map((c) => {
      const vagas = [];
      for (let dy = 0; dy <= 36; dy += 6)
        for (let dx = -42; dx <= 42; dx += 6) {
          const x = c.dia.x + dx;
          const y = c.dia.y + dy + 4;
          if (!camadas[c.dia.q.i].firme(x, y - 4)) continue;
          const custo = Math.hypot(dx, dy) * 0.5 + escrita.conflito(x - 18, y - 32, x + 18, y + 2) * 1.5;
          vagas.push(...ao(x, y, 23, 36, 25 * L).map((o) => ({ ...o, casa: [x, y], custo: custo + (o.custo ?? 0) })));
        }
      if (!vagas.length) vagas.push(...ao(c.dia.x, c.dia.y, 23, 36, 25 * L).map((o) => ({ ...o, casa: [c.dia.x, c.dia.y] })));
      const nome = rotulo([{ texto: c.nome, corpo: 29, fonte: "romana" }], vagas, "");
      const [x, y] = nome.casa;
      marcar(x - 18, y - 32, x + 18, y + 2, 40);
      return `<g class="surge" ${atraso(c.dia, 0.4)}><use href="#cidade" x="${n(x)}" y="${n(y)}"/>${nome.svg}</g>`;
    })
    .join("");
  // Em dia de recorde, o farol de "hoje" fica ao pé do vulcão para não cobrir a lava.
  const farolX = hoje.x + (hoje === recorde ? 84 : 0);
  const farolY = hoje.y - 4;
  const nomeHoje = rotulo(
    [{ texto: "hoje", corpo: 29 }],
    [...ao(farolX, farolY + 10, 30, 58, 34 * L), { x: farolX + 20, y: farolY + 28, ancora: "inicio", custo: 1 }],
    "frio",
  );

  // Mar aberto: o mês mais calmo batiza um mar, e depois de hoje ninguém sabe o que há.
  const livre = (q, largura, altura, [px, py], alcance) => {
    const opcoes = [];
    for (let y = q.y + 20; y < q.fimY - altura; y += 8)
      for (let x = q.x + 10 + largura / 2; x < q.fimX - 8 - largura / 2; x += 8) {
        const longe = Math.hypot(x - px, (y - py) * 0.7);
        if (longe < alcance && !agua.conflito(x - largura / 2 - 8, y - 26, x + largura / 2 + 8, y + altura))
          opcoes.push({ x, y, ancora: "meio", custo: longe });
      }
    return opcoes;
  };
  let mares = "";
  const alem = quadros.at(-1);
  const aguaLivre = livre(alem, 78 * L, 104 * L, [alem.fimX - 48 * L, farolY - 146], 300);
  if (aguaLivre.length) {
    const fim = rotulo(
      [
        { texto: "daqui em", corpo: 22 },
        { texto: "diante,", corpo: 22 },
        { texto: "dragões", corpo: 22 },
      ],
      aguaLivre,
      "frio no-mar",
    );
    mares += `<g class="surge" style="animation-delay:3.4s">${fim.svg}<g class="nada"><use href="#serpente" transform="translate(${n(fim.x + 6 * L)} ${n(fim.y + 86 * L)}) scale(${n(0.62 * L * 10) / 10})"/></g></g>`;
    marcar(fim.x - 46 * L, fim.y - 20, fim.x + 46 * L, fim.y + 98 * L, 40);
  }
  // Rota do navio: sai do nome e chega em hoje, sem deixar a moldura nem subir além da linha de partida.
  agua.marcar(0, alem.y, F.largura, F.partida[1] - 14, 1);
  const caminho = curvaSuave(navegar(agua, F.partida, [farolX, farolY], 62 * Math.sqrt(L)), 6);
  for (const [x, y] of caminho.pontos) marcar(x - 12, y - 12, x + 12, y + 12, 12);

  const porMes = new Map();
  for (const d of dias) {
    const m =
      porMes.get(d.data.slice(0, 7)) ??
      porMes.set(d.data.slice(0, 7), { dias: 0, total: 0, meio: null, q: d.q }).get(d.data.slice(0, 7));
    m.dias++;
    m.total += d.total;
    if (d.data.endsWith("-15")) Object.assign(m, { meio: d.centro[0], q: d.q });
  }
  const [calmo, dadosCalmo] = [...porMes]
    .filter(([, m]) => m.dias >= 28 && m.meio)
    .reduce((a, b) => (b[1].total < a[1].total ? b : a));
  const aguaCalma = livre(dadosCalmo.q, 84 * L, 34 * L, [dadosCalmo.meio, dadosCalmo.q.topo + F.linha * 6], 210);
  if (aguaCalma.length)
    mares += `<g class="surge" style="animation-delay:2.6s">${
      rotulo(
        [
          { texto: "mar de", corpo: 26 },
          { texto: mesDe(calmo), corpo: 26 },
        ],
        aguaCalma,
        "frio no-mar",
      ).svg
    }</g>`;

  // Ondas soltas onde sobrou água
  const sorte = sorteio(semanaInicial);
  const ondas = [];
  for (let t = 0; t < 900 && ondas.length < 30 * quadros.length; t++) {
    const q = quadros[t % quadros.length];
    const x = q.x + 20 + sorte() * (q.largura - 40);
    const y = q.y + 20 + sorte() * (q.altura - 34);
    if (agua.conflito(x - 26, y - 18, x + 26, y + 14) || ondas.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.6) < 84)) continue;
    ondas.push([x, y]);
  }
  const vagas = ondas
    .map(([x, y], i) => `<use class="vaga" href="#onda" x="${n(x)}" y="${n(y)}" style="animation-delay:${n(-i * 0.7)}s"/>`)
    .join("");

  // Quem se move: o navio na rota e o dragão por cima de tudo
  const [px, py] = caminho.pontos[Math.floor(caminho.pontos.length * 0.32)];
  const navio = `<use href="#navio" transform="scale(${1.42 * Math.sqrt(L)})"/>`;
  const topo = recorde.y - 112;
  const qv = recorde.q;
  const voo = curvaSuave(
    [
      [qv.x - 90, topo - 60],
      [(qv.x + recorde.x) / 2, topo + 30],
      [recorde.x, topo - 78],
      [(recorde.x + qv.fimX) / 2, topo + 6],
      [qv.fimX + 90, topo - 110],
    ],
    1,
  ).d;
  const voar = (svg) =>
    `<g>${svg}<animateMotion dur="46s" repeatCount="indefinite" rotate="auto" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;.09;.93;1" path="${voo}"/></g>`;
  const porte = 1.3 * Math.sqrt(L);
  const solto = (classe) => `<g class="${classe}" transform="scale(${n(porte)})">${dragao()}</g>`;
  const moveis =
    `<g class="fica"><g transform="translate(${n(px)} ${n(py)})">${navio}</g><g transform="translate(${n(recorde.x - 104)} ${n(topo - 34)}) rotate(-8) scale(${n(porte)})">${dragao("", false)}</g></g>` +
    `<g class="vai"><g opacity="0"><g class="nada">${navio}</g><animateMotion dur="80s" repeatCount="indefinite" path="${caminho.d}"/><animate attributeName="opacity" dur="80s" repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.02;.97;1"/></g></g>`;
  const dragoes = `<g class="vai" clip-path="url(#quadro${qv.i})"><g transform="translate(34 62)">${voar(solto("voo"))}</g>${voar(solto("bicho"))}</g>`;

  const faiscas = Array.from(
    { length: 9 },
    (_, i) =>
      `<circle class="faisca" cx="${n(recorde.x + (sorte() - 0.5) * 30)}" cy="${n(topo)}" r="${n(1.6 + sorte() * 1.8)}" style="--dx:${n((sorte() - 0.5) * 60)}px;animation-delay:${n(i * 0.42)}s"/>`,
  ).join("");
  const farol = `<g class="surge" style="animation-delay:3.1s"><circle class="pulso" cx="${n(farolX)}" cy="${n(farolY)}" r="34"/><circle class="pulso" cx="${n(farolX)}" cy="${n(farolY)}" r="34" style="animation-delay:1.5s"/><circle class="luz" cx="${n(farolX)}" cy="${n(farolY)}" r="5.5"/>${nomeHoje.svg}</g>`;

  const caixa = (q) => `M${q.x} ${q.y}H${q.fimX}V${q.fimY}H${q.x}z`;
  const corpoDoMapa =
    quadros
      .map(
        (q, i) =>
          `<g clip-path="url(#quadro${i})"><path d="${caixa(q)}" fill="url(#mar)"/>${q === qr ? `<path class="rumos surge" d="${rumos}"/>` : ""}<g clip-path="url(#abre${i})">${camadas[i].litoral}</g></g>`,
      )
      .join("") +
    `<g class="surge" style="animation-delay:1.5s">${vagas}</g><path class="rota surge" style="animation-delay:3s" d="${caminho.d}"/>` +
    quadros
      .map(
        (q, i) =>
          `<g clip-path="url(#quadro${i})">${q === qv ? `<g class="surge" ${atraso(recorde, 0.3)}><circle class="calor" cx="${n(recorde.x)}" cy="${n(topo)}" r="104" fill="url(#brilho)"/></g>` : ""}${camadas[i].simbolos.map(([d, svg]) => `<g class="brota" ${atraso(d)}>${svg}</g>`).join("")}</g>`,
      )
      .join("") +
    `<g class="surge" ${atraso(recorde, 0.4)}>${faiscas}</g>${povoados}<g class="surge" ${atraso(recorde, 0.5)}>${nomeRecorde.svg}</g>${mares}${farol}<g class="surge" transform="translate(${rx} ${ry})">${rosa(raio, config.ventos, pena)}</g><g class="titulo surge">${titulo}</g>${moveis}${dragoes}` +
    quadros.map((q) => moldura(q, semanas, pena, L)).join("") +
    (F.legenda ? legenda(F, pena) : "");

  const resumo = `Mapa de fantasia desenhado a partir das ${calendario.totalContributions} contribuições de ${config.titulo} no último ano`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${F.largura} ${F.altura}" width="${F.largura}" height="${F.altura}" role="img" aria-labelledby="t"><title id="t">${resumo}</title><style>${estilo(...temas)}</style><defs>${FIXOS}` +
    `<radialGradient id="mar" cx=".5" cy=".42" r=".78"><stop class="mar-a"/><stop class="mar-b" offset="1"/></radialGradient>` +
    `<linearGradient id="relevo" x1="0" y1="0" x2="0" y2="1"><stop class="alto-a"/><stop class="alto-b" offset=".7"/><stop class="alto-c" offset="1"/></linearGradient>` +
    `<radialGradient id="brilho"><stop class="brilho-a"/><stop class="brilho-b" offset="1"/></radialGradient>` +
    quadros
      .map(
        (q, i) =>
          `<clipPath id="quadro${i}"><path d="${caixa(q)}"/></clipPath><clipPath id="abre${i}"><rect class="abre" x="${q.x}" y="${q.y}" width="${q.largura}" height="${q.altura}"/></clipPath>`,
      )
      .join("") +
    `${pena.definicoes()}</defs><rect class="papel" width="${F.largura}" height="${F.altura}" rx="12"/>${corpoDoMapa}</svg>`
  );
}

/** Relevo de um quadro: litoral, marés e um símbolo para cada dia com contribuição. */
function desenharTerra(q, ativos, cidadesNoMar, recorde, marcar, agua, F) {
  const pontos = ativos
    .map((d) => ({ x: d.centro[0], y: d.centro[1], forca: 0.68 + 0.3 * Math.min(1, Math.log1p(d.total) / Math.log1p(20)) }))
    .concat(cidadesNoMar.map(({ dia }) => ({ x: dia.centro[0], y: dia.centro[1], forca: 0.85 })));
  const y = q.topo - 90;
  const grade = relevo({ x: q.x, y, largura: q.largura, altura: q.fimY - y, passo: 4, pontos, alcance: 23, origem: q.origem });
  const contorno = (g, nivel, minimo) =>
    curvas(g, nivel)
      .filter((v) => area(v) > minimo || area(v) < -500)
      .map(costa)
      .join("");
  const mar = distanciaDaCosta(grade);
  const perto = { ...mar, campo: mar.campo.map((v) => -v) };
  const litoral =
    [27, 19, 12, 6].map((d, i) => `<path class="mare m${3 - i}" d="${contorno(perto, -d, 200)}"/>`).join("") +
    `<path class="terra" fill-rule="evenodd" d="${contorno(grade, 0, 60)}"/><path class="planalto" fill-rule="evenodd" d="${contorno(grade, 0.3, 300)}"/>`;
  const { campo, colunas, linhas, passo } = grade;
  for (let l = 0; l < linhas; l++)
    for (let c = 0; c < colunas; c++)
      if (campo[l * colunas + c] > -0.05) {
        const px = q.x + c * passo;
        const py = y + l * passo;
        agua.marcar(px, py, px, py, 1);
      }
  const firme = (px, py) => campo[Math.round((py - y) / passo) * colunas + Math.round((px - q.x) / passo)] > 0.04;

  // A boca do vulcão fica sempre à vista: quem nasceria na frente dela dá um passo para o lado.
  const boca = recorde.q === q ? [recorde.x, recorde.y - 112] : null;
  const simbolos = [...ativos]
    .sort((a, b) => a.y + (a === recorde ? 30 : 0) - b.y - (b === recorde ? 30 : 0))
    .map((d) => {
      const { r, total } = d;
      if (d === recorde) {
        marcar(d.x - 64, d.y - 122, d.x + 64, d.y, 5);
        return [d, vulcao(d.x, d.y, 112, r)];
      }
      const alto =
        total >= 6 ? 34 + 50 * Math.min(1.1, Math.log(total / 6) / Math.log(68 / 6)) : total >= 3 ? 11 + total * 1.8 : 18;
      const lado = total >= 6 ? alto * 0.55 : 22;
      if (boca && d.y > boca[1] - 26 && d.y - alto < boca[1] + 26 && Math.abs(d.x - boca[0]) < 26 + lado)
        d.x = boca[0] + Math.sign(d.x - boca[0] || 1) * (26 + lado);
      const { x, y: base } = d;
      if (total >= 6) {
        marcar(x - alto * 0.42, base - alto, x + alto * 0.42, base, 3);
        return [d, montanha(x, base, alto, r, { neve: total >= 16 })];
      }
      if (total >= 3) {
        marcar(x - 20, base - alto, x + 20, base, 1);
        return [d, colina(x, base, alto, r)];
      }
      marcar(x - 14, base - 18, x + 14, base, 1);
      const arvores = Array.from({ length: total + 1 }, (_, i) => [
        x + (i - total / 2) * 13 + (r() - 0.5) * 5,
        base - 6 + (r() - 0.5) * 14 + (i % 2) * 5,
      ]).sort((a, b) => a[1] - b[1]);
      return [d, arvores.map(([a, b]) => `<use href="#${r() < 0.62 ? "pinho" : "copado"}" x="${n(a)}" y="${n(b)}"/>`).join("")];
    });
  return { litoral, simbolos, firme };
}

/** A régua da borda é o próprio calendário: cada casa é uma semana. */
function moldura(q, semanas, pena, L) {
  let casas = "";
  let meses = "";
  for (let x = q.x, i = 0; x < q.fimX - 1; x += q.passo, i++)
    if (i % 2 === 0) casas += `M${n(x)} ${q.fimY}h${n(Math.min(q.passo, q.fimX - x))}v9h${n(-Math.min(q.passo, q.fimX - x))}z`;
  for (let s = q.de; s < q.ate; s++) {
    const primeiro = semanas[s].contributionDays.find((d) => d.date.endsWith("-01"));
    if (!primeiro) continue;
    const x = q.inicio + (s - q.de) * q.passo;
    meses +=
      `<path class="linha" d="M${n(x)} ${q.fimY + 9}v8"/>` +
      pena.escrever(mesDe(primeiro.date).slice(0, 3), { x: x + 5, y: q.fimY + 9 + 20 * L, corpo: 24 * L });
  }
  return `<path class="linha" d="M${q.x} ${q.y}H${q.fimX}V${q.fimY}H${q.x}zM${q.x} ${q.fimY + 9}H${q.fimX}"/><g class="escala"><path d="${casas}"/>${meses}</g>`;
}

function legenda(F, pena) {
  const y = F.legenda;
  const corpo = 23;
  const r = sorteio(4);
  const itens = [
    [0, "", "Cada dia com contribuição vira terra:"],
    [36, `<use href="#pinho" x="10" y="3"/><use href="#copado" x="25" y="5"/>`, "1 ou 2"],
    [50, colina(23, 3, 17, r), "3 a 5"],
    [46, montanha(21, 5, 32, r), "6 a 15"],
    [50, montanha(23, 6, 38, r, { neve: true }), "16 ou mais"],
    [42, `<use href="#cidade" x="19" y="5"/>`, "projeto novo"],
  ];
  const vao = 26;
  const larguras = itens.map(([w, , t]) => w + (w ? 6 : 0) + pena.medir(t, "italica", corpo));
  let x = (F.largura - larguras.reduce((a, b) => a + b, 0) - vao * (itens.length - 1)) / 2;
  return (
    `<g class="escala">` +
    itens
      .map(([w, simbolo, texto], i) => {
        const svg =
          `<g transform="translate(${n(x)} ${y})">${simbolo}</g>` + pena.escrever(texto, { x: x + w + (w ? 6 : 0), y, corpo });
        x += larguras[i] + vao;
        return svg;
      })
      .join("") +
    "</g>"
  );
}
