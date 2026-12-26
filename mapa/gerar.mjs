// Busca as contribuições no GitHub e grava os mapas em SVG.
// Uso: GITHUB_TOKEN=... node mapa/gerar.mjs [pasta de saída]

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { desenharCorte } from "./corte.mjs";
import { desenharMapa } from "./mapa.mjs";
import { TEMAS } from "./temas.mjs";

const config = JSON.parse(readFileSync(new URL("config.json", import.meta.url), "utf8"));
const saida = process.argv[2] ?? "saida";

async function buscarCalendario(login) {
  const query = `query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount } } }
      }
    }
  }`;
  const resposta = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const corpo = await resposta.json();
  if (!corpo.data?.user) throw new Error(`O GitHub respondeu ${resposta.status}: ${JSON.stringify(corpo.errors ?? corpo)}`);
  return corpo.data.user.contributionsCollection.contributionCalendar;
}

const calendario = await buscarCalendario(config.perfil);
const { escuro, claro } = TEMAS;
const mapa = (formato, ...temas) => desenharMapa(calendario, config, formato, temas);
const corte = (formato, ...temas) => desenharCorte(config, formato, temas);

// No celular há um arquivo só, que acompanha o tema do aparelho.
// Safari antigo não informa o tema a imagens SVG e mostra sempre a versão clara.
const arquivos = {
  "mapa-escuro": mapa("largo", escuro),
  "mapa-claro": mapa("largo", claro),
  "mapa-celular": mapa("celular", claro, escuro),
  "corte-escuro": corte("largo", escuro),
  "corte-claro": corte("largo", claro),
  "corte-celular": corte("celular", claro, escuro),
};
mkdirSync(saida, { recursive: true });
for (const [nome, svg] of Object.entries(arquivos)) {
  writeFileSync(`${saida}/${nome}.svg`, svg);
  console.log(`${nome}.svg  ${Math.round(svg.length / 1024)} KB`);
}
