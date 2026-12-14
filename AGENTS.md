# A Pidgey’s Adventure

Jogo de plataforma 2.5D em JavaScript e Three.js.\
O esbuild gera um único `index.html` na raiz para jogar offline.\
Há narração em pt-BR e controles por teclado e toque.

## Protocolo de sessão

- Leia `ESTADO.md` primeiro. Trabalhe em uma única tarefa por sessão.
- Use o mapa abaixo e abra só os arquivos necessários à tarefa.
- Preserve as alterações locais do usuário.
- Responda de forma curta. Se houver falha, mostre só o erro relevante, nunca o log inteiro.
- Edite os arquivos-fonte em `src/` e rode `npm run build` para regenerar o jogo.
  Nunca edite o `index.html` gerado na raiz.
- Ao terminar qualquer tarefa, atualize `ESTADO.md`. Só faça commit se o usuário pedir.

## Mapa rápido

- `build.mjs` executa a compilação com esbuild.
- `src/` contém o código, a página e os estilos do jogo.
- `arte/`, `models/` e `som/` contêm os recursos visuais, modelos 3D e áudio.
- `docs/imagens/` contém a capa e as capturas do README.
- `teste/` reúne testes de navegador, scripts de prévia e capturas.
  `teste/jogar.mjs` é a entrada de `npm test`.

### Onde procurar em `src/`

| Assunto | Arquivos de partida |
| --- | --- |
| Inicialização e lógica do jogo | `main.js`, `logic.js` |
| Página e estilos | `index.html`, `style.css` |
| Recursos e modelos | `assets.js`, `models.js` |
| Áudio e vocalizações | `audio.js`, `cries.js` |
| Floresta, vegetação, riacho e insetos | `forest.js`, `botany.js`, `creek.js`, `insects.js` |
| Poleiros e contatos | `perch.js`, `contact.js` |
| Cenas e grupo | `film.js`, `finale.js`, `party.js` |
| Batalha e rajadas | `battle.js`, `gust.js` |
| Pintura e menu | `paint.js`, `paintMenu.js` |

## Comandos na raiz

- Instale as dependências com `npm ci` (requer Node.js e npm).
- Compile com `npm run build` (`node build.mjs`).
- Para jogar localmente, abra o `index.html` da raiz em um navegador com WebGL 2.
  O jogo dispensa servidor e o `package.json` não define script para servir.
- Antes do primeiro teste, instale o Chromium com `npx playwright install chromium`.
- Após compilar, rode `npm test` (`node teste/jogar.mjs`).
