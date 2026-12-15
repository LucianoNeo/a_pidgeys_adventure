# Estado de A Pidgey’s Adventure

Atualizado em 14/12/2026.

## Onde paramos

- `paint.js` aplica sombras verde-azuladas à madeira e verdes iluminados ao musgo.
  `perch.js`, `forest.js` e `creek.js` usam a paleta nos galhos, plataformas e margens.
  Build e `npm test -- rapido` passaram. Captura da fase em `teste/fase.jpg`.
- A v0.0.1 está pronta. A abertura foi aprovada, com ajuste posterior no apoio dos pais no galho.
- Na cena do ninho, `film.js` fixa as patas dos pais no musgo e posiciona uma sombra por pata.
  `main.js` repassa a inclinação do galho e `party.js` mantém as pernas apoiadas ao abrir as asas.
- A tela inicial mostra a versão no canto inferior direito. O build lê o valor de `package.json`.
- Cada push na `main` aciona `.github/workflows/pages.yml` para compilar e publicar o HTML no GitHub Pages.
- `src/film.js` reajusta a câmera e o ritmo da queda, do impacto e da retomada do voo
  do pai. O contato com o chão passa a usar a geometria do modelo na pose atual.
- `src/party.js` ajusta as piscadas e a postura do corpo e das asas durante o impacto,
  fornece os vértices para calcular o contato e remove o efeito de pincel dos insetos.
- `src/perch.js` redesenha grama e flores com texturas geradas em canvas e malhas separadas.
- `forest.js` amplia o galho alto, ajusta o fundo à inclinação da câmera e aumenta
  o mapa de sombras para 2048². `models.js` usa uma semente fixa para as pinceladas.
- `main.js` ajusta câmera e tempo das poses. Com `src/index.html` e `style.css`, adiciona dicas
  animadas e acessíveis, clarão de dano e GIF de carregamento no lugar da barra.
- `build.mjs` incorpora `arte/pidgey-loading.gif` ao HTML. Em `audio.js`, a música
  inicia em 78% e os efeitos e a voz em 100%.
- Em `teste/jogar.mjs`, a verificação de olhos em `garras` aceita o quadro 4 em pelo
  menos duas das três amostras. `teste/previa.mjs` aceita `PIDGEY_CHROMIUM` e grava
  a prévia da luta a partir de 47 s, com duração de 24,5 s e áudio silencioso.
- Dois scripts usam Playwright para capturas. `teste/gravar.mjs` automatiza
  a partida e salva vídeo em 720p e áudio separados em `teste/full.webm` e `teste/sound.webm`.
  `teste/pose.mjs` avança a abertura em etapas e captura `rise0.jpg` a `rise5.jpg` na raiz.

## Próximo passo

Aguardar a definição da próxima tarefa. Não há revisão pendente da abertura.

## Decisões travadas

- O jogo usa JavaScript e Three.js. Os arquivos-fonte ficam em `src/`.
- `npm run build` usa esbuild para reunir código, modelos, imagens, fontes e áudio
  em um único `index.html` na raiz. O jogo funciona offline em navegador com WebGL 2.
- Ande com A/D, ←/→ ou analógico. Pule com Espaço ou pena e repita no ar para bater as asas.
- Para pular a abertura, use Esc ou “Pular cena”. Para pausar, use Esc, P ou o botão de pausa.

## Problemas conhecidos

nenhum registrado
