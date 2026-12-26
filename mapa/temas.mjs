// Cores e estilo. As mesmas formas servem para o tema escuro e para o claro.

export const TEMAS = {
  escuro: {
    papel: "#090d19",
    mar: "#111b38",
    fundo: "#080d1b",
    terra: "#222a47",
    planalto: "#2a3356",
    alto: "#4a5992",
    tinta: "#dcc18a",
    texto: "#f6eedb",
    agua: "#74cdd6",
    mata: "#1f5560",
    brasa: "#ff8552",
    sombra: "#070b17",
    claro: "#f6eedb",
    contorno: "#0b1022",
    bicho: "#0c1226",
    pelo: "#dcc18a",
    ardor: 0.8,
    r0: "#313b60",
    r1: "#262f50",
    r2: "#1b2b4a",
    r3: "#131b34",
    vazio: "#060914",
    nuvem: "#1a2342",
    noite: 1,
  },
  claro: {
    papel: "#f6efdd",
    mar: "#e0eceb",
    fundo: "#c3d8dc",
    terra: "#f3e7c8",
    planalto: "#ecdcb4",
    alto: "#fffcf4",
    tinta: "#3d2c1c",
    texto: "#2a1d12",
    agua: "#2f7887",
    mata: "#9fb173",
    brasa: "#c23f1f",
    sombra: "#6b5136",
    claro: "#fffaf0",
    contorno: "#3d2c1c",
    bicho: "#3d2c1c",
    pelo: "#f3e7c8",
    ardor: 0.42,
    r0: "#ecdcb4",
    r1: "#e3cc9c",
    r2: "#d3d6c0",
    r3: "#c3b08c",
    vazio: "#4a3825",
    nuvem: "#fffaf0",
    noite: 0,
  },
};

const variaveis = (tema) =>
  `:root{${Object.entries(tema)
    .map(([nome, cor]) => `--${nome}:${cor}`)
    .join(";")}}`;

/** Com dois temas, o desenho troca sozinho conforme a preferência de quem vê. */
export const estilo = (tema, noEscuro) =>
  variaveis(tema) + (noEscuro ? `@media(prefers-color-scheme:dark){${variaveis(noEscuro)}}` : "") + FORMAS;

const FORMAS = `
path,circle{stroke-linejoin:round;stroke-linecap:round}
.papel{fill:var(--papel)}
.mar-a{stop-color:var(--mar)}.mar-b{stop-color:var(--fundo)}
.alto-a{stop-color:var(--alto)}.alto-b{stop-color:var(--terra)}.alto-c{stop-color:var(--terra);stop-opacity:0}
.brilho-a{stop-color:var(--brasa);stop-opacity:var(--ardor)}.brilho-b{stop-color:var(--brasa);stop-opacity:0}
.rumos{stroke:var(--tinta);stroke-width:.8;opacity:.16;fill:none}
.terra{fill:var(--terra);stroke:var(--tinta);stroke-width:2}
.planalto{fill:var(--planalto)}
.mare{fill:none;stroke:var(--agua);stroke-width:1.1}
.m0{opacity:.62}.m1{opacity:.38}.m2{opacity:.22}.m3{opacity:.12}
.corpo{fill:url(#relevo);stroke:var(--tinta);stroke-width:1.8}
.sombra{fill:var(--sombra);opacity:.48}
.sulco{fill:none;stroke:var(--tinta);stroke-width:.95;opacity:.75}
.neve{fill:var(--claro)}
.lava{fill:none;stroke:var(--brasa);stroke-width:3.4}
.cratera{fill:var(--brasa);stroke:var(--tinta);stroke-width:1.6}
.copa{fill:var(--mata);stroke:var(--tinta);stroke-width:1.1}
.muro,.vela{fill:var(--claro);stroke:var(--contorno);stroke-width:1.3}
.porta{fill:var(--contorno)}
.casco{fill:var(--tinta);stroke:var(--contorno)}
.mastro{fill:var(--brasa);stroke:var(--tinta);stroke-width:1.2}
.couro,.asa{fill:var(--bicho);stroke:var(--pelo);stroke-width:1.2}
.escama{fill:var(--bicho);stroke:var(--agua);stroke-width:1.6}
.olho{fill:var(--claro)}
.risco,.vaga{fill:none;stroke:var(--agua);stroke-width:1.4;opacity:.6}
.voo{opacity:.3}.voo path,.voo circle{fill:var(--sombra);stroke:none}
.rota{fill:none;stroke:var(--brasa);stroke-width:2.2;stroke-dasharray:.1 8}
.nome{fill:var(--texto)}.quente{fill:var(--brasa)}.frio{fill:var(--agua)}
.halo{fill:var(--terra);stroke:var(--terra);stroke-width:300}
.no-mar .halo{fill:var(--mar);stroke:var(--mar)}
.pulso{fill:none;stroke:var(--agua);stroke-width:2.2;opacity:.55}
.luz{fill:var(--agua)}
.faisca{fill:var(--brasa);opacity:0}
.titulo{fill:var(--texto)}
.escala{fill:var(--tinta)}
.linha{fill:none;stroke:var(--tinta);stroke-width:1.4}
.aro{fill:none;stroke:var(--tinta);stroke-width:1}
.pelo-claro{fill:var(--papel);stroke:var(--tinta);stroke-width:.8}
.pelo-escuro{fill:var(--tinta)}
.r0{fill:var(--r0)}.r1{fill:var(--r1)}.r2{fill:var(--r2)}.r3{fill:var(--r3)}.rocha{stroke:var(--tinta);stroke-width:1.8}
.veios,.raizes{fill:none;stroke:var(--tinta);stroke-width:1;opacity:.3}.v2{stroke-width:2.4;stroke-dasharray:.1 10;opacity:.42}.v3{opacity:.34}
.magma{fill:var(--brasa);stroke:var(--tinta);stroke-width:1.6}.recheio{stroke:none}.nucleo{fill:#ffd9a0}.tunel-borda,.tunel{fill:none;stroke-linejoin:miter;stroke-linecap:butt}
.tunel-borda{stroke:var(--tinta);stroke-width:19}.tunel{stroke:var(--vazio);stroke-width:15.6}.caverna{fill:var(--vazio);stroke:var(--tinta);stroke-width:1.8}
.moedas{stroke:#f2c45a;stroke-width:5;fill:none}.tampa{fill:#8a4b2a;stroke:#f2c45a;stroke-width:1.5}.fecho{fill:#f2c45a}.chama{fill:#ffd9a0}
.osso{fill:none;stroke:var(--tinta);stroke-width:1.5}.cristal{fill:var(--agua);fill-opacity:.28;stroke:var(--agua);stroke-width:1.4}.faceta{fill:none;stroke:var(--agua);stroke-width:.9;opacity:.8}
.lamina{fill:var(--agua);fill-opacity:.34;stroke:var(--agua);stroke-width:1.4}.estrela{fill:var(--claro);opacity:calc(var(--noite)*.7)}.lua{fill:var(--claro);opacity:var(--noite)}
.algodao{fill:var(--nuvem);stroke:var(--tinta);stroke-width:1.5}.brilho-c{stop-color:var(--brasa)}
.vai{display:none}
@media(prefers-reduced-motion:no-preference){
.vai{display:inline}.fica{display:none}
.surge{animation:surge 1s ease-out backwards}
.abre{transform-origin:0 0;animation:abre 3.4s cubic-bezier(.35,.05,.3,1) backwards}
.brota{transform-box:fill-box;transform-origin:50% 100%;animation:brota .55s cubic-bezier(.2,1.5,.4,1) backwards}
.m0,.m1,.m2,.m3{animation:mare 7s ease-in-out infinite}.m1{animation-delay:-1.2s}.m2{animation-delay:-2.4s}.m3{animation-delay:-3.6s}
.gira{animation:gira 240s linear infinite}
.calor{transform-box:fill-box;transform-origin:50% 50%;animation:calor 4.5s ease-in-out infinite}
.lava{animation:lava 4.5s ease-in-out infinite}
.faisca{animation:faisca 3.6s ease-out infinite}
.pulso{transform-box:fill-box;transform-origin:50% 50%;animation:pulso 3s ease-out infinite}
.nada{animation:nada 6s ease-in-out infinite}
.tocha{transform-box:fill-box;transform-origin:50% 50%;animation:calor 1.7s ease-in-out infinite}
.vaga{animation:vaga 6s ease-in-out infinite}
.nuvem{animation:nuvem 48s ease-in-out infinite}
}
@keyframes nuvem{50%{transform:translateX(46px)}}
@keyframes surge{from{opacity:0}}
@keyframes abre{from{transform:scaleX(0)}}
@keyframes brota{from{opacity:0;transform:scaleY(0)}}
@keyframes mare{50%{opacity:.04}}
@keyframes gira{to{transform:rotate(360deg)}}
@keyframes calor{50%{opacity:.5;transform:scale(.86)}}
@keyframes lava{50%{stroke-width:2.4}}
@keyframes faisca{0%{opacity:0;transform:translate(0,0)}12%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-74px)}}
@keyframes pulso{from{opacity:.9;transform:scale(.25)}to{opacity:0;transform:scale(1.25)}}
@keyframes nada{50%{transform:translateY(3px)}}
@keyframes vaga{50%{opacity:.12}}
`.replace(/\n/g, "");
