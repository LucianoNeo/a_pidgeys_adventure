# A Pidgey’s Adventure

[![Menu de A Pidgey’s Adventure com Pidgey em um galho iluminado pelo sol](docs/imagens/capa.jpg)](https://lucianoneo.github.io/a_pidgeys_adventure/)

[Jogar v0.0.1 no GitHub Pages](https://lucianoneo.github.io/a_pidgeys_adventure/)

Para jogar localmente, execute `npm ci` e `npm run build`. Abra **index.html** com um navegador que tenha WebGL 2 ativo. O jogo inteiro fica nesse arquivo e funciona offline. Para ver a abertura com áudio, deixe o ícone do alto-falante ligado e escolha **Iniciar aventura**.

## Bosque da Aurora

| Entre as copas | Descanso no ninho |
|:---:|:---:|
| ![Pidgey salta sobre Butterfree entre dois galhos](docs/imagens/borboleta.jpg) | ![Pidgey se aconchega no ninho à margem do riacho](docs/imagens/descanso.jpg) |
| **Travessia do riacho** | **Primeira rajada** |
| ![Pidgey atravessa o riacho sobre um tronco flutuante](docs/imagens/trecho25.jpg) | ![Pidgey usa GUST contra Beedrill e os galhos que bloqueiam a passagem](docs/imagens/rajada.jpg) |

A abertura dura 101,4 segundos e termina com um salto do ninho até o primeiro galho. Na fase 1 estendida, aviste a pena da mãe na copa. Pule o galho frágil antes que ele se parta. Depois, escolha um dos dois caminhos na bifurcação. Pouse no ninho da margem para ativar o ponto de descanso e recuperar os três corações. O ninho só restaura a vida na primeira visita. A correnteza leva a pena. Atravesse pelas pedras e pelo tronco móvel. Espere o Beedrill subir no último vão e alcance a pena após o salto. Galhos quebrados indicam a trilha adiante. Pidgey começa com três corações. Cada queda ou golpe tira um coração. Uma queda causada pelo golpe conta uma única vez. Ao receber um golpe, o filhote recua, tenta se equilibrar com as asas e se recupera onde aterrissar. Se cair, volta ao último galho seguro ou ao ponto de retorno na margem. Sem corações, aparece Game Over. Tentar novamente reinicia a fase com três corações.

| Ação | Teclado | Tela sensível ao toque |
|---|---|---|
| Andar | A e D ou setas | Segure uma das setas |
| Pular | Espaço | Toque na pena |
| GUST | X | Botão de vento |
| Bater as asas | Solte e pressione Espaço outra vez no ar | Toque outra vez no ar |
| Pular abertura | Esc | Pular cena |
| Pausar | Esc ou P | Botão de pausa |

Nos vãos largos, salte perto da ponta e bata as asas no ponto mais alto. Cada pouso restaura uma batida de asas. Para rever a abertura, volte ao início pelo menu de pausa.

- **Caterpie e Weedle** patrulham os dois galhos mais compridos. Pule por cima ou acerte-os ao descer para dar um pequeno salto extra.
- **Metapod e Kakuna** pendem de fios e balançam. Um salto simples permite passar por baixo.
- **Butterfree** voa sobre um dos vãos da copa. Use o impulso das asas para ganhar altura.
- **Beedrill** patrulha o último vão do riacho. Espere sua subida e bata as asas no alto do salto.

## Implementação

Os dez GLBs fornecidos no projeto ficam em `models/assets-main/models/opt/regular/`. O empacotador lê apenas os IDs 10 a 18 e 717. O jogo inclui o decodificador Draco e não consulta o GitHub ao abrir. As licenças que acompanham o repositório, o Three.js e as fontes estão no HTML.

A abertura usa os modelos de Pidgey, Pidgeotto e Pidgeot. A ave misteriosa recebe um material de silhueta. O jogo anima as articulações dos modelos sem clipes e utiliza o clipe do Beedrill. No menu inicial, o **cubo** abre o importador de GLBs opcionais. Mudanças feitas ali valem até recarregar o jogo. O botão **Restaurar** recupera o modelo incorporado.

A câmera usa perspectiva e acompanha o movimento no plano lateral. As superfícies dos galhos têm profundidade, musgo, vegetação e sombras projetadas. A pintura da floresta foi criada para este protótipo com [Hoa](https://store.steampowered.com/app/1484900/Hoa/) como referência visual.

| Arquivo | Função |
|---|---|
| src/party.js e src/local.js | Importação local, pose, animação dos esqueletos e materiais |
| src/film.js, src/battle.js e src/contact.js | Câmera, coreografia, contato entre as aves e ajuste das garras aos ombros |
| src/logic.js, src/creek.js e src/insects.js | Percurso, descida, riacho, colisões, inimigos e pontos de retorno |
| src/forest.js e src/perch.js | Vegetação, galhos, parallax e sombras |
| src/main.js e src/audio.js | Controles, sincronização e sons de jogo |
| som/ | Música, narração e efeitos já mixados |

Os arquivos de produção e as gravações brutas ficam fora do repositório.

A trilha, a narração e as legendas já estão em `som/`. Para refazer somente o pacote e os testes, não é preciso gerar o áudio de novo.

## Reproduzir os testes

Com Node.js e npm na pasta do projeto, execute os comandos abaixo. Os testes usam Chromium com renderização por software. A gravação das prévias também requer FFmpeg.

```sh
npm ci
npm run build
npx playwright install chromium
node teste/fisica.mjs
node teste/insetos.mjs
node teste/riacho.mjs
npm test
node teste/modelos.mjs
node teste/toque.mjs
```

O teste de física percorre a fase em cinco intervalos de atualização. O teste de colisões verifica o retorno após contato com cada inimigo. O teste do riacho cobre a descida, o galho frágil, o checkpoint e a travessia pelas pedras e pelo tronco. O teste de navegador percorre a abertura e a fase com relógio de animação controlado e comandos de teclado, verifica os dez IDs incorporados e registra as capturas. O teste com toque emulado acompanha a abertura em tempo real. O teste do importador usa um GLB Draco geométrico gerado localmente.

Após o riacho, pegue a pena da mãe e acompanhe o sonho de 10 segundos em que Pidgey aprende a mover as folhas com a mãe. Os dois se comunicam com cantos, gestos e expressões, sem falas nem legendas. A pena libera **GUST**: pressione X ou toque no botão de vento para atingir o lado para onde Pidgey olha. A rajada derruba inimigos por alguns instantes, afasta galhos e abre a passagem final. O mesmo Beedrill volta na margem; avance pela passagem para concluir a fase.


## Encerramento

Depois de abrir a passagem, ande para a direita. A cena de 27 segundos mostra Pidgey acolhendo a pena da mãe e seguindo os galhos partidos até um mirante. Apenas o narrador tem voz humana. A cena termina com “Continua...” e o jogo retorna ao menu.
