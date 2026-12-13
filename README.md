# A Pidgey’s Adventure

[![Pidgey em um galho ao sol da manhã](docs/imagens/capa.jpg)](https://lucianoneo.github.io/a_pidgeys_adventure/)

**[Jogar no navegador](https://lucianoneo.github.io/a_pidgeys_adventure/)** · Versão 0.0.1

Explore a floresta de galho em galho com Pidgey nesta aventura de plataforma 2.5D. Jogue com teclado ou toque e ligue o som para ouvir a trilha e a narração em português.

![Pidgey entre as copas iluminadas da floresta](docs/imagens/floresta.jpg)

## Controles básicos

| Ação | Teclado | Tela sensível ao toque |
|---|---|---|
| Andar | A e D ou ← e → | Arraste o analógico |
| Pular | Espaço | Toque na pena |
| Bater as asas | Pressione Espaço novamente no ar | Toque novamente no ar |
| Pular a abertura | Esc | Pular cena |
| Pausar | Esc ou P | Botão de pausa |

## Jogar localmente

Com Node.js e npm instalados, execute na pasta do projeto

```sh
npm ci
npm run build
```

Abra o arquivo `index.html` gerado na raiz em um navegador com WebGL 2. O jogo funciona offline após a compilação.

## Desenvolvimento

O jogo usa JavaScript e Three.js. O esbuild reúne o código de `src/`, os modelos, as imagens, as fontes e o áudio em um único arquivo HTML.

Para executar os testes de navegador após a compilação, use

```sh
npx playwright install chromium
npm test
```
