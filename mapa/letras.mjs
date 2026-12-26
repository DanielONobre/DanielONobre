// Escreve texto como contorno, para o mapa ficar idêntico em qualquer aparelho.
import { readFileSync } from "node:fs";

const FONTES = JSON.parse(readFileSync(new URL("letras.json", import.meta.url), "utf8"));

function glifo(letra, fonte) {
  const encontrado = FONTES[fonte].glifos[letra];
  if (!encontrado) throw new Error(`A letra "${letra}" não existe em letras.json`);
  return encontrado;
}

/** Caneta que reaproveita cada letra já desenhada no arquivo. */
export function caneta() {
  const usadas = new Map();
  const id = (letra, fonte) => {
    const nome = fonte[0] + letra.codePointAt(0).toString(36);
    usadas.set(nome, glifo(letra, fonte)[1]);
    return nome;
  };

  function medir(texto, fonte, corpo, espaco = 0) {
    const { kerning } = FONTES[fonte];
    let x = 0;
    for (let i = 0; i < texto.length; i++) x += glifo(texto[i], fonte)[0] + espaco + (kerning[texto[i] + texto[i + 1]] ?? 0);
    return ((x - espaco) * corpo) / 1000;
  }

  function escrever(texto, { x, y, corpo, fonte = "italica", ancora = "inicio", espaco = 0, atributos = "" }) {
    const { kerning } = FONTES[fonte];
    const largura = medir(texto, fonte, corpo, espaco);
    const inicio = ancora === "meio" ? x - largura / 2 : ancora === "fim" ? x - largura : x;
    let letras = "";
    let cursor = 0;
    for (let i = 0; i < texto.length; i++) {
      const [avanco, traco] = glifo(texto[i], fonte);
      if (traco) {
        letras += `<use href="#${id(texto[i], fonte)}"${cursor ? ` x="${cursor}"` : ""}/>`;
      }
      cursor += avanco + espaco + (kerning[texto[i] + texto[i + 1]] ?? 0);
    }
    return `<g transform="translate(${+inicio.toFixed(1)} ${+y.toFixed(1)}) scale(${+(corpo / 1000).toFixed(4)})"${atributos && " " + atributos}>${letras}</g>`;
  }

  /** Distribui palavras em volta de um círculo, uma por setor. */
  function emVolta(palavras, raio, corpo, fonte = "italica") {
    const { kerning } = FONTES[fonte];
    const distancia = Math.round((raio * 1000) / corpo);
    let letras = "";
    palavras.forEach((palavra, k) => {
      let cursor = -(medir(palavra, fonte, 1000, 30) / 2);
      for (let i = 0; i < palavra.length; i++) {
        const [avanco, traco] = glifo(palavra[i], fonte);
        const meio = cursor + avanco / 2;
        const graus = (k * 360) / palavras.length + (meio / distancia) * (180 / Math.PI);
        if (traco)
          letras += `<use href="#${id(palavra[i], fonte)}" transform="rotate(${+graus.toFixed(1)}) translate(${Math.round(-avanco / 2)} ${-distancia})"/>`;
        cursor += avanco + 30 + (kerning[palavra[i] + palavra[i + 1]] ?? 0);
      }
    });
    return `<g transform="scale(${+(corpo / 1000).toFixed(4)})">${letras}</g>`;
  }

  const definicoes = () => [...usadas].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join("");
  return { medir, escrever, emVolta, definicoes };
}
