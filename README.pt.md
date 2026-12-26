<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — Designer de Capas 3D para Celular

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**Demonstração ao vivo:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · [Bahasa Indonesia](README.id.md) · [中文（简体）](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Português** · [Русский](README.ru.md)

Aplicativo web para criar capas de celular personalizadas sobre um modelo 3D:
pinte padrões nas costas da capa, adicione imagens/texto, escolha o modelo do
celular e o material da capa e depois baixe o design ou sua renderização 3D.

Construído com Next.js 16, React 19, TypeScript, Tailwind CSS 4,
Three.js / @react-three/fiber / @react-three/drei.

## Prévia

![Demonstração animada: criando uma capa de celular com tema pôr do sol neon no Custom Case Studio](docs/assets/preview.gif)

[Assista ao vídeo de demonstração em alta qualidade (MP4, 9,2 s)](docs/assets/preview.mp4)

### Capturas de tela

**Editor desktop — tema escuro**

![Editor desktop mostrando um design personalizado de pôr do sol neon em uma capa de celular 3D](docs/assets/desktop-editor.png)

**Editor desktop — tema claro**

![Editor desktop no tema claro com o mesmo design personalizado de capa de celular](docs/assets/desktop-editor-light.png)

**Editor móvel**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="Editor móvel responsivo com navegação inferior e prévia da capa em 3D" width="320" />
</p>

## Interface

- **Tutorial contextual**: um spotlight de boas-vindas único explica o espaço de trabalho 3D e, depois, dicas curtas aparecem conforme você descobre ferramentas, adiciona camadas ou abre Exportar. As dicas seguem o idioma da interface e são lembradas no `localStorage`.

O layout do editor segue o padrão do Adobe Photoshop:

- **Barra de ferramentas superior** (`src/components/PaintToolbar.tsx`): todas as
  ferramentas de pintura (mover, pincel, aerógrafo, dedo, desfocar, borracha,
  preencher área, conta-gotas, linha, retângulo, elipse), simetria, modo de forma,
  tamanho do pincel, opacidade e botões de adicionar camada/imagem/texto.
- **Camadas de pintura** (`src/components/LayerPanel.tsx`, `src/lib/paint-engine.ts`):
  adicione quantas camadas de pintura no estilo Photoshop precisar pela barra de
  ferramentas ou pelo painel de camadas. Cada camada de pintura tem sua própria
  tela raster, então pincel, borracha, preenchimento, formas e simetria afetam
  apenas a camada de pintura selecionada, enquanto a ordem das camadas decide a
  composição com imagens e texto. Camadas de pintura podem ser selecionadas,
  renomeadas, reordenadas, duplicadas, ocultadas, bloqueadas ou excluídas (a
  última camada de pintura permanece); pintar fica bloqueado com um aviso quando
  a camada de pintura selecionada está oculta ou bloqueada.
- **Imagens e texto diretamente na capa 3D** (`src/components/TransformGizmo.tsx`,
  `src/components/PainterOverlay.tsx`, `src/lib/layer-transform.ts`): após
  pressionar **Imagem** (ou **Texto** / adesivo), a camada aparece diretamente na
  capa e a ferramenta **Mover (V)** é ativada automaticamente. Na superfície da
  capa 3D: arraste a imagem para mover, arraste a alça de canto para redimensionar
  (a proporção da imagem permanece travada) e arraste a alça superior para girar.
  As alterações são sincronizadas imediatamente com o painel 2D de Camadas e Área
  de Impressão, salvas no histórico de desfazer/refazer, e o gizmo não é
  exportado no PNG da renderização 3D.
- **Cursor da tela** (`src/lib/tool-cursors.ts`): o cursor na viewport 3D muda
  para o ícone da ferramenta ativa (com o ponto de ação na ponta de trabalho)
  para pincel, aerógrafo, dedo, desfocar, borracha, preencher área, conta-gotas e
  mover; ferramentas de forma (linha, retângulo, elipse) usam cursor **em cruz**.
  Aplica-se tanto pela barra de ferramentas quanto pelos atalhos de teclado
  V/B/S/U/K/E/F/I/L/R/O. Ao orbitar a câmera (clique direito / Shift+arrastar) o
  cursor vira `grabbing` e volta após soltar.
- **Aerógrafo, dedo e desfocar** (`spray`, `smudge`, `blur`): o aerógrafo espalha
  pontos de tinta suaves (mais densos com pincel grande), o dedo arrasta a cor
  existente ao longo do traço e desfocar suaviza os pixels sob o pincel. Eles
  respeitam simetria, opacidade, tamanho do pincel e a máscara de recorte da
  câmera, pintam na camada de pintura ativa (bloqueado com aviso se oculta ou
  travada) e suportam desfazer/refazer e Esc para cancelar.
- **Ferramentas de forma** (`line`, `rect`, `ellipse`): as formas nunca são
  colocadas automaticamente no centro. O usuário arrasta a partir de um ponto
  inicial na superfície da capa para posicioná-las e dimensioná-las, com prévia
  ao vivo e leitura de tamanho em **mm** que segue o cursor. Segure **Shift** para
  travar quadrado / círculo ou linhas em múltiplos de 45°, pressione **Esc** para
  cancelar. Clicar sem arrastar não cria nenhuma forma e não adiciona nada ao
  histórico.
- **Barra lateral esquerda**: seleção do modelo do celular, material da capa, cor
  do corpo, adesivos e projetos.
- **Barra lateral direita**: painel **Camadas**, painel **Cor**, depois Área de
  Impressão 2D + controles de visualização.
- **Painel de Cor** (`src/components/ColorPanel.tsx`): seletor de cor HSV com
  quadrado de saturação/brilho e controle deslizante de matiz, entradas HEX & RGB,
  paleta rápida, cores recentes e um **banco de cores personalizado** (salvo em
  `localStorage`) que pode ser aplicado à cor do pincel ou à cor do corpo da capa.
- **Tablet (768–1279px)**: os painéis esquerdo e direito abrem por botões de
  gaveta no cabeçalho. **Celular (<768px)**: a barra superior permanece visível
  (com rolagem horizontal) e os painéis são acessados pela navegação inferior
  (Capa, Cor, Camada, Adesivo, Visualizar).

## Idiomas

- O seletor de idioma fica no **cabeçalho** como dropdown (não botões
  segmentados).
- Idioma padrão: **English**. A escolha do usuário é salva em `localStorage`
  (`ccs.locale`) e o atributo `<html lang>` acompanha o idioma ativo.
- Idiomas suportados (10): English, Bahasa Indonesia, 中文（简体）, 日本語,
  한국어, Español, Français, Deutsch, Português, Русский.
- Os dicionários English/Indonesian ficam em `src/lib/i18n/dict-common.ts`,
  `dict-tools.ts`, `dict-panels.ts`, `dict-scene.ts`; os dicionários de outros
  idiomas ficam em `src/lib/i18n/locales/*.ts` com o tipo
  `Record<TranslationKey, string>`, garantindo a completude de todas as chaves em
  tempo de compilação. A lista de idiomas é configurada em
  `src/lib/i18n/languages.ts`.

## Execução

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Modelo 3D da capa

A geometria da capa é gerada proceduralmente (`src/lib/outline.ts`,
`src/lib/case-spec.ts`, `src/lib/case-geometry.ts`) em milímetros e depois
escalada para unidades de cena (`1 unit = 35 mm`). O formato da capa segue capas
de proteção reais: paredes laterais + bordas arredondadas, placa traseira com
recorte para câmera, borda frontal de tela, borda protetora da câmera, relevos de
botões, aberturas USB-C e alto-falante na parte inferior, além de um painel de
impressão com proporção de tela 5:12 sem distorção.

O módulo de câmera, o vidro da tela e o corpo do celular dentro da capa são
usados como referência de forma e dimensões (não apenas uma capa vazia). As
dimensões dos celulares seguem as seguintes referências públicas:

| Modelo no app        | Referência                       | Dimensões (mm)        | Fonte                                                                                              |
| -------------------- | -------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------- |
| iPhone 15 Pro        | Apple iPhone 15 Pro              | 70,6 × 146,61 × 8,25  | Apple Accessory Design Guidelines (desenho dimensional, citado via Xem Studio)                     |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max          | 76,73 × 159,86 × 8,25 | idem                                                                                               |
| iPhone 15            | Apple iPhone 15                  | 71,63 × 147,64 × 7,81 | idem                                                                                               |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra         | 79,0 × 162,3 × 8,6    | Especificações oficiais Samsung; raio do canto ≈ 6 mm; layout da câmera medido em renders oficiais |
| Pixel 8 Pro          | Google Pixel 8 Pro               | 76,5 × 162,6 × 8,8    | Especificações da Google Store; visor e lentes medidos em renders oficiais                         |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5 (dobrado) | 67,1 × 154,9 × 13,4   | Especificações oficiais Samsung; layout da câmera estimado em renders oficiais                     |
| Xiaomi 14            | Xiaomi 14                        | 71,5 × 152,8 × 8,2    | Especificações oficiais Xiaomi; layout da câmera estimado em renders oficiais                      |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                  | 75,3 × 161,4 × 9,2    | Especificações oficiais Xiaomi; layout da câmera estimado em renders oficiais                      |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G             | 74,24 × 161,15 × 7,98 | Especificações oficiais Xiaomi; layout da câmera estimado em renders oficiais                      |
| Galaxy S24           | Samsung Galaxy S24               | 70,6 × 147,0 × 7,6    | Especificações oficiais Samsung; layout da câmera estimado em renders oficiais                     |
| Galaxy A55           | Samsung Galaxy A55               | 77,4 × 161,1 × 8,2    | Especificações oficiais Samsung; layout da câmera estimado em renders oficiais                     |

Observação: posições de câmera não publicadas em desenhos dimensionais oficiais
(Pixel 8 Pro, Galaxy Z Fold5, Xiaomi 14, Xiaomi 14 Ultra, Redmi Note 13 Pro 5G, Galaxy S24, Galaxy A55, parte do layout do S24 Ultra) são estimativas
medidas a partir de renders oficiais, não números oficiais do fabricante.

## Scripts

```bash
npm run dev    # servidor de desenvolvimento
npm run build  # build de produção
npm run start  # executar o resultado do build
npm run lint   # eslint
npm run typecheck # verificação de tipos (gera antes os tipos de rotas do Next.js)
```

## Contribuindo

Contribuições são bem-vindas! Veja [`CONTRIBUTING.md`](CONTRIBUTING.md) para configuração, convenções de código, regras de tradução e a lista de verificação de pull requests.

## Licença

Este projeto está licenciado sob a [Apache License 2.0](LICENSE). Consulte o
arquivo [`LICENSE`](LICENSE) para o texto completo.

Copyright © 2026 ferdyanhandoko.

### Aviso legal

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
