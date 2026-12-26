# Como o mapa funciona

Toda madrugada uma GitHub Action lê o meu calendário de contribuições, redesenha o mapa e publica os SVGs na branch `output`. É Node puro, sem dependências e sem serviço de terceiros. Do litoral ao contorno das letras, tudo sai dos arquivos desta pasta.

## O que cada coisa significa

| No mapa | No calendário |
| --- | --- |
| Posição | Cada coluna é uma semana. Cada linha é um dia, do domingo (em cima) ao sábado |
| Mar | Dias sem contribuição |
| Árvores | 1 ou 2 contribuições no dia |
| Colina | 3 a 5 |
| Montanha | 6 a 15 |
| Montanha com neve | 16 ou mais |
| Vulcão | O dia com mais contribuições |
| Castelo | Um projeto, no dia em que o repositório foi criado |
| Farol "hoje" | O último dia do calendário. Depois dele, só dragões |
| "mar de..." | O mês mais calmo do ano |

O ruído que dá forma ao litoral depende da data, não da posição na tela. Por isso o continente não muda de cara a cada dia: ele só desliza para a esquerda conforme as semanas passam.

## Arquivos

| Arquivo | O que faz |
| --- | --- |
| `config.json` | Textos, projetos e camadas da stack. No dia a dia, é o único que precisa mudar |
| `gerar.mjs` | Busca o calendário na API do GitHub e grava os seis SVGs |
| `mapa.mjs` | Monta o mapa |
| `corte.mjs` | Monta o corte da stack |
| `terreno.mjs` | Ruído, relevo e litoral (marching squares) |
| `rota.mjs` | Acha o caminho do navio por água (Dijkstra) e espaço livre para os nomes |
| `simbolos.mjs` | Montanhas, árvores, castelos, navio e dragões |
| `letras.mjs` e `letras.json` | Escrevem os textos como contorno, sem depender de fonte instalada |
| `temas.mjs` | Cores e animações |

## Rodar na sua máquina

Bash:

```bash
GITHUB_TOKEN=$(gh auth token) node mapa/gerar.mjs saida
```

PowerShell:

```powershell
$env:GITHUB_TOKEN = gh auth token; node mapa/gerar.mjs saida
```

Os SVGs ficam em `saida/`.

- **Projeto novo:** acrescente em `cidades`, com a data no formato `AAAA-MM-DD`.
- **Stack nova:** mude `camadas` e atualize também o texto alternativo da imagem no README do perfil.

## Fazer um igual

1. Copie a pasta `mapa/` e o arquivo `.github/workflows/mapa.yml` para o repositório do seu perfil.
2. Troque os dados em `mapa/config.json`.
3. Faça o push e use no seu README os SVGs da branch `output`.

## Crédito

As letras são contornos da [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant), distribuída sob a [SIL Open Font License](OFL.txt).
