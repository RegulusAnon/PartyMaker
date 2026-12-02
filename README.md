# Party Maker — editor de infobox de partido político

Editor de **infoboxes de partidos políticos** no estilo clássico da Wikipedia, com pré-visualização ao vivo e exportação de **PNG em alta resolução**, wikitext, HTML, JSON e link compartilhável. Irmão do [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor) (conflitos militares), inspirado no [PartyBox](https://theameliamay.github.io/PartyBox/), com muito mais campos e opções.

**Site:** https://regulusanon.github.io/PartyMaker/

**Idiomas:** Português · [English](en/README.md) · [Español](es/README.md) · [Français](fr/README.md) · [Русский](ru/README.md)

**Powered by Patheon Team**

---

## Como usar

1. Abra o site (ou o `index.html` direto do disco: não precisa de servidor nem de instalação).
2. Escolha um exemplo em **Exemplos…** ou comece com **Limpar**.
3. Edite os campos à esquerda; a caixa à direita muda a cada tecla.
4. Clique numa linha da caixa para pular direto ao campo correspondente.
5. Clique em **Exportar PNG** e escolha resolução (2×, 3× ou 4×) e margem.

O projeto é salvo automaticamente no navegador (`localStorage`). Para levá-lo a outro computador, use **Salvar JSON** / **Abrir** ou **Link**.

### Formatação nos campos

| Você digita | Resultado na caixa |
|---|---|
| `[[Social-democracia]]` | link azul |
| `[[Partido X\|PX]]` | link azul com texto "PX" |
| `'''negrito'''` / `''itálico''` | **negrito** / *itálico* |
| `<br />` ou Enter (em áreas de texto) | quebra de linha |

## Funcionalidades

- **Pré-visualização ao vivo** numa folha de artigo (com parágrafo de abertura gerado automaticamente) ou no modo **Só a caixa**; zoom de 150%.
- **Visual fiel à Wikipedia:** bordas `#a2a9b1`, fundo `#f8f9fa`, texto `#202122`, links `#3366cc`, `border-spacing` de 3px, largura em `em`, tipografia sans-serif (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Lato, Helvetica, Arial, sans-serif`), tamanhos do Vector 2022 (14,08px) ou clássico (12,32px). Sem cor de partido, o cabeçalho fica transparente, igual ao `colorcode` vazio da Wikipedia.
- **Cabeçalho na cor do partido** em três estilos (preenchido, faixa, neutro), com texto em contraste automático ou manual.
- **Informações básicas:** nome, nome nativo, sigla, país, slogan, hino, fundação, dissolução, site.
- **Imagens:** logo, bandeira do partido e símbolo eleitoral, por upload local (com miniatura) ou URL, com largura ajustável, largura total e legenda.
- **Cores** oficiais e de facto ilimitadas (seletor + hex + nome); a primeira oficial colore o cabeçalho.
- **Listas dinâmicas** (adicionar, remover, arrastar ou mover por setas): cargos e líderes, trajetória (cisão, fusão, antecessor, sucessor), ideologias, filiações, alas, câmaras, campos personalizados (linha, cabeçalho ou texto largo).
- **Posição política** em texto, com **espectro visual** opcional e campos separados **social/fiscal**. Também opcional: **compasso político** de dois eixos (econômico esquerda/direita × social libertário/autoritário, de −10 a +10), com quadrantes coloridos. Dá para arrastar o ponto ou usar os controles deslizantes. O compasso entra na caixa, no PNG e, como comentário, no wikitext.
- **Organização:** sede, jornal, think tank, membros + ano, religião.
- **Representação:** câmaras com barra de composição "assentos / total" (cor da barra ajustável).
- **Resultados eleitorais:** tabela editável (linhas e colunas livres) dentro da caixa.
- **Ordem das seções** por arrastar e soltar, com opção de ocultar cada seção ou dar-lhe um cabeçalho colorido.
- **Notas (opcional):** uma nota por linha, exibidas numeradas no rodapé da caixa e exportadas como `footnotes` no wikitext.
- **Ala paramilitar / braço armado** entre as sugestões de alas, para partidos reais ou hipotéticos.
- **Mostrar/ocultar campos vazios.**
- **Desfazer/refazer** (Ctrl+Z / Ctrl+Y) e **Limpar**.
- **Exportações:**
  - **PNG** 2×/3×/4×, só a caixa, fundo branco, margem opcional; baixar ou copiar para a área de transferência.
  - **HTML** autônomo com o CSS embutido.
  - **Wikitext** para `{{Infobox political party}}` (+ tabela `wikitable` de resultados).
  - **JSON** do projeto (com imagens embutidas) para salvar/abrir.
  - **Link compartilhável:** o projeto vai comprimido no próprio link (`#p=…`), sem servidor.
- **Exemplos fictícios:** Partido da Aurora Democrática, União Liberal Conservadora, Aliança Verde Federal.
- **Exemplos reais**, com dados das infoboxes da Wikipedia em inglês (dezembro de 2026): Partido Comunista da União Soviética, Partido Nacional Fascista, Partido de Ação Popular (Singapura), Partido Liberal Democrata (Japão) e MPLA (Angola). Usam todos os recursos: cores, assentos, resultados eleitorais, alas, espectro, compasso e notas. As posições no compasso são estimativas editoriais, não vêm da Wikipedia.
- **Cinco idiomas:** português, inglês, espanhol, francês e russo, cada um com a sua página (`/`, `/en/`, `/es/`, `/fr/`, `/ru/`) e o seu README. O seletor de idioma troca de página sem perder o projeto, e os rótulos da caixa podem ficar num idioma diferente do da interface.
- **Tema claro/escuro**, layout responsivo (abas Editor/Prévia no celular), navegação por teclado, rótulos acessíveis e foco visível.
- **Funciona offline**: nenhuma CDN; o `html2canvas` está em `vendor/`.

## Como o PNG é gerado

A caixa é desenhada fora da tela com o mesmo CSS da prévia e rasterizada pelo [html2canvas](https://html2canvas.hertzen.com/) (cópia local em `vendor/`). Logos em SVG são convertidos antes em bitmap na resolução escolhida, para não distorcer. Se o html2canvas falhar, entra um renderizador alternativo por SVG `foreignObject`.

Imagens por **URL** só entram no PNG se o site de origem permitir CORS; caso contrário o editor avisa. Para garantir, baixe a imagem e use **Enviar arquivo**.

## Estrutura

```text
index.html                 página em português (fonte única do HTML)
en/ es/ fr/ ru/            páginas e READMEs de cada idioma (index.html gerado)
tools/gen-langs.py         gera en/ es/ fr/ ru/index.html a partir do index.html
style.css                  estilos da interface
script.js                  estado, editor, infobox (CSS em BOX_CSS), exportações, traduções
vendor/html2canvas.min.js  html2canvas 1.4.1 (MIT)
```

O CSS da infobox fica em `script.js` (constante `BOX_CSS`) para que prévia, PNG e HTML exportado usem exatamente as mesmas regras.

As páginas de idioma usam os mesmos `style.css`, `script.js` e `vendor/` da raiz. Ao mudar o `index.html`, rode `python3 tools/gen-langs.py` para atualizá-las. As traduções ficam em `script.js` (constante `I18N`).

## Créditos

- Desenvolvimento: **Patheon Team**.
- Inspiração: [PartyBox](https://theameliamay.github.io/PartyBox/) e [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor).
- [html2canvas](https://github.com/niklasvh/html2canvas) © Niklas von Hertzen, licença MIT (`vendor/html2canvas.LICENSE`).
- Estilo visual baseado nas infoboxes da Wikipedia. Projeto independente, sem afiliação com a Wikipedia ou a Wikimedia Foundation; nenhum logotipo dessas marcas é usado. Os exemplos são fictícios.

Licença MIT — veja `LICENSE`.

---

**Powered by Patheon Team**
