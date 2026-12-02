/* ==========================================================================
   Party Maker — editor de infobox de partido político
   Vanilla JS, sem build. Organização:
     1. utilitários          6. folha do artigo (prévia)
     2. traduções (i18n)     7. editor (formulário)
     3. CSS da infobox       8. eventos, undo/redo, autosave
     4. estado e exemplos    9. exportações (PNG, HTML, wikitext, JSON, link)
     5. renderização da caixa 10. inicialização
   ========================================================================== */
'use strict';

/* ---------- 1. utilitários ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const clone = o => JSON.parse(JSON.stringify(o));
/* escapa HTML — apóstrofo é preservado de propósito, pois é a marcação de negrito/itálico */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const has = v => String(v ?? '').trim() !== '';
const safeSrc = u => (/^(https?:\/\/|data:image\/)/i.test(String(u || '').trim()) ? String(u).trim() : '');
const safeHref = u => { u = String(u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return u; };
const strip = s => String(s ?? '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\/\/\S+ ([^\]]+)\]/g, '$1').replace(/'{2,}/g, '');

/* Marcação "wiki-lite": [[link]], [[destino|texto]], [http://url texto], '''negrito''', ''itálico'', quebra de linha */
function inl(s) {
  let h = esc(s);
  h = h.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '<span class="lnk">$2</span>')
       .replace(/\[\[([^\]]+)\]\]/g, '<span class="lnk">$1</span>')
       .replace(/\[(https?:\/\/[^\s\]]+) ([^\]]+)\]/g, '<span class="lnk">$2</span>')
       .replace(/'''''(.+?)'''''/g, '<b><i>$1</i></b>')
       .replace(/'''(.+?)'''/g, '<b>$1</b>')
       .replace(/''(.+?)''/g, '<i>$1</i>')
       .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
       .replace(/\r?\n/g, '<br>');
  return h;
}

/* contraste: escolhe o texto (branco ou #202122) mais legível sobre a cor */
function lum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 1;
  const n = parseInt(m[1], 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}
const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
const autoText = hex => contrast(lum(hex), 1) >= contrast(lum(hex), lum('#202122')) ? '#ffffff' : '#202122';
const normHex = v => { v = String(v || '').trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v.slice(1).split('').map(c => c + c).join(''); return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null; };
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

/* ---------- 2. traduções ---------- */
/* ui = textos da interface; box = rótulos que aparecem dentro da infobox */
const I18N = {
  pt: {
    ui: {
      skip: 'Pular para o editor', tagline: 'editor de infobox de partido político', presets: 'Exemplos', new: 'Limpar', open: 'Abrir', save: 'Salvar JSON', share: 'Link', html: 'HTML', wikitext: 'Wikitext', png: 'Exportar PNG',
      tabEditor: 'Editor', tabPreview: 'Prévia', viewArticle: 'Artigo', viewBox: 'Só a caixa', zoom2: 'Ampliar 150%', clickHint: 'Clique numa linha da caixa para editá-la.',
      undo: 'Desfazer (Ctrl+Z)', redo: 'Refazer (Ctrl+Y)', theme: 'Tema claro/escuro', uiLang: 'Idioma da interface',
      cBasic: 'Informações básicas', cImages: 'Logo e imagens', cColors: 'Cores', cLeaders: 'Liderança', cHist: 'Trajetória', cIdeo: 'Ideologia e posição', cAffil: 'Filiações', cWings: 'Alas', cOrg: 'Organização', cSeats: 'Representação', cCustom: 'Campos personalizados', cEl: 'Resultados eleitorais', cLook: 'Aparência', cOrder: 'Ordem das seções',
      fName: 'Nome do partido', fNative: 'Nome nativo', fAbbr: 'Abreviação / sigla', fCountry: 'País', fSlogan: 'Slogan / lema', fAnthem: 'Hino', fFounded: 'Data de fundação', fDissolved: 'Data de dissolução (opcional)', fWebsite: 'Site oficial',
      fLogo: 'Logo', fFlag: 'Bandeira do partido', fSymbol: 'Símbolo eleitoral', imgUrl: 'URL da imagem (https://…)', imgUploaded: '(arquivo enviado)', upload: 'Enviar arquivo', remove: 'Remover', size: 'Largura', fullW: 'Largura total', caption: 'Legenda', noImg: 'sem imagem',
      colorName: 'Nome da cor', official: 'Oficial', defacto: 'De facto', addColor: '+ Cor', colorNote: 'A primeira cor oficial colore o cabeçalho (a menos que você escolha outra em Aparência).',
      leaderTitle: 'Cargo', leaderName: 'Nome', addLeader: '+ Cargo',
      kSplit: 'Cisão de', kMerger: 'Fusão de', kPred: 'Precedido por', kSucc: 'Sucedido por', histV: 'Partido / organização', addHist: '+ Item',
      ideoPh: 'Ideologia', addIdeo: '+ Ideologia', fPosition: 'Posição política', posPh: 'ex.: Centro-esquerda', spec: 'Mostrar espectro visual', specUse: 'Usar rótulo', axes: 'Campos separados social / fiscal', fSocial: 'Posição social', fFiscal: 'Posição fiscal', fReligion: 'Religião',
      affT: 'Tipo de filiação', affN: 'Organização', addAffil: '+ Filiação', wingT: 'Ala', wingN: 'Nome', addWing: '+ Ala',
      fHq: 'Sede', fNews: 'Jornal oficial', fThink: 'Think tank', fMembers: 'Número de membros', fYear: 'Ano',
      seatsHead: 'Título do cabeçalho (vazio = padrão)', chamber: 'Câmara / casa', seats: 'Assentos', total: 'Total', addChamber: '+ Câmara', seatsColor: 'Cor da barra',
      customT: 'Rótulo', customV: 'Conteúdo', addCustom: '+ Campo', kRow: 'Linha', kHeader: 'Cabeçalho', kFull: 'Texto largo',
      elOn: 'Mostrar resultados eleitorais na caixa', elTitle: 'Título (vazio = padrão)', addRow: '+ Linha', addCol: '+ Coluna', delCol: 'Remover coluna',
      boxLang: 'Idioma dos rótulos da caixa', width: 'Largura da caixa', fontSize: 'Tamanho do texto', fsN: 'Vector 2022 (14,08 px)', fsS: 'Vector clássico (12,32 px)', headStyle: 'Estilo do cabeçalho', hsFill: 'Preenchido', hsBar: 'Faixa', hsPlain: 'Neutro',
      headColor: 'Cor do cabeçalho', headAuto: 'Usar a 1ª cor oficial', textColor: 'Texto do cabeçalho', tcAuto: 'Automático', tcWhite: 'Branco', tcBlack: 'Preto', showEmpty: 'Mostrar campos vazios na caixa', fontFam: 'Fonte', ffWiki: 'Sans-serif da Wikipedia', ffSys: 'Sans-serif do navegador', ffSerif: 'Serifada',
      orderNote: 'Arraste pela alça ⠿ ou use as setas. Desmarque para ocultar a seção; “Cabeçalho” adiciona uma faixa com o título da seção.', secHead: 'Cabeçalho',
      markup: "Formatação: [[link]], [[destino|texto]], '''negrito''', ''itálico''.", up: 'Mover para cima', down: 'Mover para baixo', drag: 'Arrastar para reordenar', del: 'Remover',
      cleared: 'Caixa limpa. Ctrl+Z desfaz.', presetLoaded: 'Exemplo carregado. Ctrl+Z desfaz.', copied: 'Copiado.', copyFail: 'Pressione Ctrl+C para copiar o texto selecionado.', downloaded: 'Arquivo baixado.', opened: 'Projeto aberto.', badJson: 'Arquivo inválido.', fromLink: 'Projeto carregado do link.',
      linkTitle: 'Link compartilhável', linkNote: 'Todo o projeto fica dentro do próprio link (depois do #). Nada é enviado a servidores.', linkImgs: 'Imagens enviadas grandes foram omitidas do link — use “Salvar JSON” para levá-las junto.', copy: 'Copiar', close: 'Fechar', download: 'Baixar', downloadTxt: 'Baixar .txt', downloadHtml: 'Baixar .html',
      htmlTitle: 'HTML da infobox', htmlNote: 'HTML autônomo com o CSS embutido — cole em qualquer página.', wikiTitle: 'Wikitext', wikiNote: 'Código para a predefinição {{Infobox political party}}. Imagens precisam ser enviadas ao Wikimedia Commons separadamente.',
      pngTitle: 'Exportar PNG', pngNote: 'A imagem contém só a infobox, sem o editor nem o artigo.', resolution: 'Resolução', margin: 'Margem branca', generating: 'Gerando imagem…', pngFail: 'Não foi possível gerar a imagem neste navegador.', pngCors: 'Alguma imagem por URL não pôde ser incluída (bloqueio CORS do site de origem). Baixe a imagem e use “Enviar arquivo”.', copyImg: 'Copiar imagem', imgCopied: 'Imagem copiada.', imgCopyFail: 'Este navegador não copia imagens — use Baixar.', saveHint: 'Se o download não funcionar, clique com o botão direito na imagem e escolha “Salvar imagem”.', imgErr: 'Não foi possível ler a imagem.',
      presetPick: 'Exemplos…', presetBlank: 'Em branco', credit: 'Powered by Patheon Team',
      lead: S => leadPT(S), secHist: 'História', secIdeo: 'Ideologia', secEl: 'Desempenho eleitoral', autosaveOff: 'Armazenamento local indisponível: use Salvar JSON.'
    },
    box: {
      abbr: 'Sigla', founded: 'Fundação', dissolved: 'Dissolução', split: 'Cisão de', merger: 'Fusão de', pred: 'Antecessor', succ: 'Sucessor', hq: 'Sede', news: 'Jornal', think: 'Think tank', members: 'Membros', ideology: 'Ideologia', position: 'Espectro político', social: 'Social', fiscal: 'Fiscal', religion: 'Religião', colors: 'Cores', colorsDf: 'Cores (de facto)', slogan: 'Lema', anthem: 'Hino', seatsHead: 'Representação', symbol: 'Símbolo eleitoral', flag: 'Bandeira', website: 'Página oficial', country: 'País', elections: 'Resultados eleitorais',
      s_abbr: 'Sigla', s_leaders: 'Liderança', s_dates: 'História', s_history: 'Trajetória', s_org: 'Organização', s_wings: 'Alas', s_ideology: 'Ideologia', s_affil: 'Filiações', s_colors: 'Identidade', s_motto: 'Lema e hino', s_seats: 'Representação', s_symbols: 'Símbolo e bandeira', s_custom: 'Campos personalizados', s_elections: 'Resultados eleitorais', s_web: 'Página oficial', s_country: 'País',
      leaderSug: ['Presidente', 'Líder', 'Secretário-geral', 'Vice-presidente', 'Fundador', 'Porta-voz', 'Tesoureiro', 'Líder na Câmara', 'Líder no Senado', 'Presidente de honra'],
      affSug: ['Afiliação nacional', 'Afiliação internacional', 'Afiliação europeia', 'Afiliação continental', 'Grupo no Parlamento Europeu', 'Coligação'],
      wingSug: ['Ala jovem', 'Ala estudantil', 'Ala feminina', 'Ala LGBT', 'Ala sindical', 'Ala sênior'],
      chamSug: ['Câmara dos Deputados', 'Senado Federal', 'Assembleias Legislativas', 'Governadores', 'Prefeituras', 'Parlamento Europeu'],
      pos: ['Extrema-esquerda', 'Esquerda', 'Centro-esquerda', 'Centro', 'Centro-direita', 'Direita', 'Extrema-direita'], posExtra: ['Sincretismo', 'Tenda grande'],
      elCols: ['Eleição', 'Votos', '%', 'Assentos', '+/–', 'Posição']
    }
  },
  en: {
    ui: {
      skip: 'Skip to editor', tagline: 'political party infobox editor', presets: 'Examples', new: 'Clear', open: 'Open', save: 'Save JSON', share: 'Link', html: 'HTML', wikitext: 'Wikitext', png: 'Export PNG',
      tabEditor: 'Editor', tabPreview: 'Preview', viewArticle: 'Article', viewBox: 'Box only', zoom2: 'Zoom 150%', clickHint: 'Click a row in the box to edit it.',
      undo: 'Undo (Ctrl+Z)', redo: 'Redo (Ctrl+Y)', theme: 'Light/dark theme', uiLang: 'Interface language',
      cBasic: 'Basic information', cImages: 'Logo and images', cColors: 'Colours', cLeaders: 'Leadership', cHist: 'History', cIdeo: 'Ideology and position', cAffil: 'Affiliations', cWings: 'Wings', cOrg: 'Organisation', cSeats: 'Representation', cCustom: 'Custom fields', cEl: 'Election results', cLook: 'Appearance', cOrder: 'Section order',
      fName: 'Party name', fNative: 'Native name', fAbbr: 'Abbreviation', fCountry: 'Country', fSlogan: 'Slogan', fAnthem: 'Anthem', fFounded: 'Founded', fDissolved: 'Dissolved (optional)', fWebsite: 'Website',
      fLogo: 'Logo', fFlag: 'Party flag', fSymbol: 'Election symbol', imgUrl: 'Image URL (https://…)', imgUploaded: '(uploaded file)', upload: 'Upload file', remove: 'Remove', size: 'Width', fullW: 'Full width', caption: 'Caption', noImg: 'no image',
      colorName: 'Colour name', official: 'Official', defacto: 'De facto', addColor: '+ Colour', colorNote: 'The first official colour fills the header (unless you pick another one under Appearance).',
      leaderTitle: 'Position', leaderName: 'Name', addLeader: '+ Position',
      kSplit: 'Split from', kMerger: 'Merger of', kPred: 'Preceded by', kSucc: 'Succeeded by', histV: 'Party / organisation', addHist: '+ Item',
      ideoPh: 'Ideology', addIdeo: '+ Ideology', fPosition: 'Political position', posPh: 'e.g. Centre-left', spec: 'Show visual spectrum', specUse: 'Use label', axes: 'Separate social / fiscal fields', fSocial: 'Social position', fFiscal: 'Fiscal position', fReligion: 'Religion',
      affT: 'Affiliation type', affN: 'Organisation', addAffil: '+ Affiliation', wingT: 'Wing', wingN: 'Name', addWing: '+ Wing',
      fHq: 'Headquarters', fNews: 'Newspaper', fThink: 'Think tank', fMembers: 'Membership', fYear: 'Year',
      seatsHead: 'Header title (empty = default)', chamber: 'Chamber / house', seats: 'Seats', total: 'Total', addChamber: '+ Chamber', seatsColor: 'Bar colour',
      customT: 'Label', customV: 'Content', addCustom: '+ Field', kRow: 'Row', kHeader: 'Header', kFull: 'Wide text',
      elOn: 'Show election results in the box', elTitle: 'Title (empty = default)', addRow: '+ Row', addCol: '+ Column', delCol: 'Remove column',
      boxLang: 'Box label language', width: 'Box width', fontSize: 'Text size', fsN: 'Vector 2022 (14.08 px)', fsS: 'Classic Vector (12.32 px)', headStyle: 'Header style', hsFill: 'Filled', hsBar: 'Stripe', hsPlain: 'Neutral',
      headColor: 'Header colour', headAuto: 'Use the first official colour', textColor: 'Header text', tcAuto: 'Automatic', tcWhite: 'White', tcBlack: 'Black', showEmpty: 'Show empty fields in the box', fontFam: 'Font', ffWiki: 'Wikipedia sans-serif', ffSys: 'Browser sans-serif', ffSerif: 'Serif',
      orderNote: 'Drag by the ⠿ handle or use the arrows. Untick to hide a section; “Header” adds a coloured bar with the section title.', secHead: 'Header',
      markup: "Formatting: [[link]], [[target|text]], '''bold''', ''italic''.", up: 'Move up', down: 'Move down', drag: 'Drag to reorder', del: 'Remove',
      cleared: 'Box cleared. Ctrl+Z to undo.', presetLoaded: 'Example loaded. Ctrl+Z to undo.', copied: 'Copied.', copyFail: 'Press Ctrl+C to copy the selected text.', downloaded: 'File downloaded.', opened: 'Project opened.', badJson: 'Invalid file.', fromLink: 'Project loaded from link.',
      linkTitle: 'Shareable link', linkNote: 'The whole project lives inside the link itself (after the #). Nothing is sent to any server.', linkImgs: 'Large uploaded images were left out of the link — use “Save JSON” to keep them.', copy: 'Copy', close: 'Close', download: 'Download', downloadTxt: 'Download .txt', downloadHtml: 'Download .html',
      htmlTitle: 'Infobox HTML', htmlNote: 'Self-contained HTML with embedded CSS — paste it into any page.', wikiTitle: 'Wikitext', wikiNote: 'Code for the {{Infobox political party}} template. Images must be uploaded to Wikimedia Commons separately.',
      pngTitle: 'Export PNG', pngNote: 'The image contains only the infobox — no editor, no article.', resolution: 'Resolution', margin: 'White margin', generating: 'Generating image…', pngFail: 'Could not generate the image in this browser.', pngCors: 'An image loaded by URL could not be included (the source site blocks CORS). Download it and use “Upload file”.', copyImg: 'Copy image', imgCopied: 'Image copied.', imgCopyFail: 'This browser cannot copy images — use Download.', saveHint: 'If the download does not work, right-click the image and choose “Save image”.', imgErr: 'Could not read the image.',
      presetPick: 'Examples…', presetBlank: 'Blank', credit: 'Powered by Patheon Team',
      lead: S => leadEN(S), secHist: 'History', secIdeo: 'Ideology', secEl: 'Electoral performance', autosaveOff: 'Local storage unavailable: use Save JSON.'
    },
    box: {
      abbr: 'Abbreviation', founded: 'Founded', dissolved: 'Dissolved', split: 'Split from', merger: 'Merger of', pred: 'Preceded by', succ: 'Succeeded by', hq: 'Headquarters', news: 'Newspaper', think: 'Think tank', members: 'Membership', ideology: 'Ideology', position: 'Political position', social: 'Social', fiscal: 'Fiscal', religion: 'Religion', colors: 'Colours', colorsDf: 'Colours (de facto)', slogan: 'Slogan', anthem: 'Anthem', seatsHead: 'Seats', symbol: 'Election symbol', flag: 'Party flag', website: 'Website', country: 'Country', elections: 'Election results',
      s_abbr: 'Abbreviation', s_leaders: 'Leadership', s_dates: 'History', s_history: 'Lineage', s_org: 'Organisation', s_wings: 'Wings', s_ideology: 'Ideology', s_affil: 'Affiliations', s_colors: 'Identity', s_motto: 'Slogan and anthem', s_seats: 'Seats', s_symbols: 'Symbol and flag', s_custom: 'Custom fields', s_elections: 'Election results', s_web: 'Website', s_country: 'Country',
      leaderSug: ['Leader', 'President', 'Chairperson', 'General Secretary', 'Deputy Leader', 'Founder', 'Spokesperson', 'Treasurer', 'Parliamentary leader', 'Senate leader'],
      affSug: ['National affiliation', 'International affiliation', 'European affiliation', 'Regional affiliation', 'European Parliament group', 'Coalition'],
      wingSug: ['Youth wing', 'Student wing', "Women's wing", 'LGBT wing', 'Trade union wing', 'Seniors wing'],
      chamSug: ['House of Commons', 'House of Lords', 'House of Representatives', 'Senate', 'Governorships', 'European Parliament'],
      pos: ['Far-left', 'Left-wing', 'Centre-left', 'Centre', 'Centre-right', 'Right-wing', 'Far-right'], posExtra: ['Syncretic', 'Big tent'],
      elCols: ['Election', 'Votes', '%', 'Seats', '+/–', 'Position']
    }
  },
  es: {
    ui: {
      skip: 'Saltar al editor', tagline: 'editor de ficha de partido político', presets: 'Ejemplos', new: 'Limpiar', open: 'Abrir', save: 'Guardar JSON', share: 'Enlace', html: 'HTML', wikitext: 'Wikitexto', png: 'Exportar PNG',
      tabEditor: 'Editor', tabPreview: 'Vista previa', viewArticle: 'Artículo', viewBox: 'Solo la ficha', zoom2: 'Ampliar 150%', clickHint: 'Haz clic en una fila de la ficha para editarla.',
      undo: 'Deshacer (Ctrl+Z)', redo: 'Rehacer (Ctrl+Y)', theme: 'Tema claro/oscuro', uiLang: 'Idioma de la interfaz',
      cBasic: 'Información básica', cImages: 'Logo e imágenes', cColors: 'Colores', cLeaders: 'Liderazgo', cHist: 'Trayectoria', cIdeo: 'Ideología y posición', cAffil: 'Afiliaciones', cWings: 'Alas', cOrg: 'Organización', cSeats: 'Representación', cCustom: 'Campos personalizados', cEl: 'Resultados electorales', cLook: 'Apariencia', cOrder: 'Orden de las secciones',
      fName: 'Nombre del partido', fNative: 'Nombre nativo', fAbbr: 'Abreviatura / siglas', fCountry: 'País', fSlogan: 'Eslogan / lema', fAnthem: 'Himno', fFounded: 'Fundación', fDissolved: 'Disolución (opcional)', fWebsite: 'Sitio web',
      fLogo: 'Logo', fFlag: 'Bandera del partido', fSymbol: 'Símbolo electoral', imgUrl: 'URL de la imagen (https://…)', imgUploaded: '(archivo subido)', upload: 'Subir archivo', remove: 'Quitar', size: 'Ancho', fullW: 'Ancho completo', caption: 'Pie de imagen', noImg: 'sin imagen',
      colorName: 'Nombre del color', official: 'Oficial', defacto: 'De facto', addColor: '+ Color', colorNote: 'El primer color oficial rellena la cabecera (salvo que elijas otro en Apariencia).',
      leaderTitle: 'Cargo', leaderName: 'Nombre', addLeader: '+ Cargo',
      kSplit: 'Escisión de', kMerger: 'Fusión de', kPred: 'Precedido por', kSucc: 'Sucedido por', histV: 'Partido / organización', addHist: '+ Elemento',
      ideoPh: 'Ideología', addIdeo: '+ Ideología', fPosition: 'Posición política', posPh: 'p. ej.: Centroizquierda', spec: 'Mostrar espectro visual', specUse: 'Usar etiqueta', axes: 'Campos separados social / fiscal', fSocial: 'Posición social', fFiscal: 'Posición fiscal', fReligion: 'Religión',
      affT: 'Tipo de afiliación', affN: 'Organización', addAffil: '+ Afiliación', wingT: 'Ala', wingN: 'Nombre', addWing: '+ Ala',
      fHq: 'Sede', fNews: 'Periódico', fThink: 'Think tank', fMembers: 'Afiliados', fYear: 'Año',
      seatsHead: 'Título de la cabecera (vacío = predeterminado)', chamber: 'Cámara', seats: 'Escaños', total: 'Total', addChamber: '+ Cámara', seatsColor: 'Color de la barra',
      customT: 'Etiqueta', customV: 'Contenido', addCustom: '+ Campo', kRow: 'Fila', kHeader: 'Cabecera', kFull: 'Texto ancho',
      elOn: 'Mostrar resultados electorales en la ficha', elTitle: 'Título (vacío = predeterminado)', addRow: '+ Fila', addCol: '+ Columna', delCol: 'Quitar columna',
      boxLang: 'Idioma de las etiquetas', width: 'Ancho de la ficha', fontSize: 'Tamaño del texto', fsN: 'Vector 2022 (14,08 px)', fsS: 'Vector clásico (12,32 px)', headStyle: 'Estilo de cabecera', hsFill: 'Relleno', hsBar: 'Franja', hsPlain: 'Neutro',
      headColor: 'Color de cabecera', headAuto: 'Usar el 1.er color oficial', textColor: 'Texto de cabecera', tcAuto: 'Automático', tcWhite: 'Blanco', tcBlack: 'Negro', showEmpty: 'Mostrar campos vacíos en la ficha', fontFam: 'Fuente', ffWiki: 'Sans-serif de Wikipedia', ffSys: 'Sans-serif del navegador', ffSerif: 'Con serifa',
      orderNote: 'Arrastra por el asa ⠿ o usa las flechas. Desmarca para ocultar; “Cabecera” añade una franja con el título de la sección.', secHead: 'Cabecera',
      markup: "Formato: [[enlace]], [[destino|texto]], '''negrita''', ''cursiva''.", up: 'Subir', down: 'Bajar', drag: 'Arrastrar para reordenar', del: 'Quitar',
      cleared: 'Ficha vacía. Ctrl+Z deshace.', presetLoaded: 'Ejemplo cargado. Ctrl+Z deshace.', copied: 'Copiado.', copyFail: 'Pulsa Ctrl+C para copiar el texto seleccionado.', downloaded: 'Archivo descargado.', opened: 'Proyecto abierto.', badJson: 'Archivo no válido.', fromLink: 'Proyecto cargado desde el enlace.',
      linkTitle: 'Enlace para compartir', linkNote: 'Todo el proyecto va dentro del propio enlace (tras el #). No se envía nada a ningún servidor.', linkImgs: 'Las imágenes subidas grandes se omitieron del enlace — usa “Guardar JSON” para conservarlas.', copy: 'Copiar', close: 'Cerrar', download: 'Descargar', downloadTxt: 'Descargar .txt', downloadHtml: 'Descargar .html',
      htmlTitle: 'HTML de la ficha', htmlNote: 'HTML autónomo con el CSS incrustado — pégalo en cualquier página.', wikiTitle: 'Wikitexto', wikiNote: 'Código para la plantilla {{Infobox political party}}. Las imágenes deben subirse a Wikimedia Commons por separado.',
      pngTitle: 'Exportar PNG', pngNote: 'La imagen contiene solo la ficha, sin editor ni artículo.', resolution: 'Resolución', margin: 'Margen blanco', generating: 'Generando imagen…', pngFail: 'No se pudo generar la imagen en este navegador.', pngCors: 'Una imagen por URL no pudo incluirse (el sitio de origen bloquea CORS). Descárgala y usa “Subir archivo”.', copyImg: 'Copiar imagen', imgCopied: 'Imagen copiada.', imgCopyFail: 'Este navegador no copia imágenes — usa Descargar.', saveHint: 'Si la descarga no funciona, haz clic derecho en la imagen y elige “Guardar imagen”.', imgErr: 'No se pudo leer la imagen.',
      presetPick: 'Ejemplos…', presetBlank: 'En blanco', credit: 'Powered by Patheon Team',
      lead: S => leadES(S), secHist: 'Historia', secIdeo: 'Ideología', secEl: 'Resultados electorales', autosaveOff: 'Almacenamiento local no disponible: usa Guardar JSON.'
    },
    box: {
      abbr: 'Abreviatura', founded: 'Fundación', dissolved: 'Disolución', split: 'Escisión de', merger: 'Fusión de', pred: 'Predecesor', succ: 'Sucesor', hq: 'Sede', news: 'Periódico', think: 'Think tank', members: 'Afiliados', ideology: 'Ideología', position: 'Posición', social: 'Social', fiscal: 'Fiscal', religion: 'Religión', colors: 'Colores', colorsDf: 'Colores (de facto)', slogan: 'Lema', anthem: 'Himno', seatsHead: 'Representación', symbol: 'Símbolo electoral', flag: 'Bandera', website: 'Sitio web', country: 'País', elections: 'Resultados electorales',
      s_abbr: 'Abreviatura', s_leaders: 'Liderazgo', s_dates: 'Historia', s_history: 'Trayectoria', s_org: 'Organización', s_wings: 'Alas', s_ideology: 'Ideología', s_affil: 'Afiliaciones', s_colors: 'Identidad', s_motto: 'Lema e himno', s_seats: 'Representación', s_symbols: 'Símbolo y bandera', s_custom: 'Campos personalizados', s_elections: 'Resultados electorales', s_web: 'Sitio web', s_country: 'País',
      leaderSug: ['Presidente', 'Líder', 'Secretario general', 'Vicepresidente', 'Fundador', 'Portavoz', 'Tesorero', 'Portavoz parlamentario', 'Portavoz en el Senado'],
      affSug: ['Afiliación nacional', 'Afiliación internacional', 'Afiliación europea', 'Afiliación regional', 'Grupo en el Parlamento Europeo', 'Coalición'],
      wingSug: ['Organización juvenil', 'Ala estudiantil', 'Ala femenina', 'Ala LGBT', 'Ala sindical', 'Ala de mayores'],
      chamSug: ['Congreso de los Diputados', 'Senado', 'Parlamentos autonómicos', 'Gobernaciones', 'Alcaldías', 'Parlamento Europeo'],
      pos: ['Extrema izquierda', 'Izquierda', 'Centroizquierda', 'Centro', 'Centroderecha', 'Derecha', 'Extrema derecha'], posExtra: ['Sincretismo', 'Atrapalotodo'],
      elCols: ['Elección', 'Votos', '%', 'Escaños', '+/–', 'Puesto']
    }
  },
  fr: {
    ui: {
      skip: "Aller à l’éditeur", tagline: 'éditeur d’infobox de parti politique', presets: 'Exemples', new: 'Effacer', open: 'Ouvrir', save: 'Enregistrer JSON', share: 'Lien', html: 'HTML', wikitext: 'Wikicode', png: 'Exporter PNG',
      tabEditor: 'Éditeur', tabPreview: 'Aperçu', viewArticle: 'Article', viewBox: 'Infobox seule', zoom2: 'Zoom 150 %', clickHint: 'Cliquez sur une ligne de l’infobox pour la modifier.',
      undo: 'Annuler (Ctrl+Z)', redo: 'Rétablir (Ctrl+Y)', theme: 'Thème clair/sombre', uiLang: 'Langue de l’interface',
      cBasic: 'Informations de base', cImages: 'Logo et images', cColors: 'Couleurs', cLeaders: 'Direction', cHist: 'Historique', cIdeo: 'Idéologie et positionnement', cAffil: 'Affiliations', cWings: 'Organisations associées', cOrg: 'Organisation', cSeats: 'Représentation', cCustom: 'Champs personnalisés', cEl: 'Résultats électoraux', cLook: 'Apparence', cOrder: 'Ordre des sections',
      fName: 'Nom du parti', fNative: 'Nom d’origine', fAbbr: 'Sigle', fCountry: 'Pays', fSlogan: 'Slogan / devise', fAnthem: 'Hymne', fFounded: 'Fondation', fDissolved: 'Dissolution (facultatif)', fWebsite: 'Site web',
      fLogo: 'Logo', fFlag: 'Drapeau du parti', fSymbol: 'Symbole électoral', imgUrl: 'URL de l’image (https://…)', imgUploaded: '(fichier envoyé)', upload: 'Envoyer un fichier', remove: 'Retirer', size: 'Largeur', fullW: 'Pleine largeur', caption: 'Légende', noImg: 'aucune image',
      colorName: 'Nom de la couleur', official: 'Officielle', defacto: 'De facto', addColor: '+ Couleur', colorNote: 'La première couleur officielle remplit l’en-tête (sauf si vous en choisissez une autre dans Apparence).',
      leaderTitle: 'Fonction', leaderName: 'Nom', addLeader: '+ Fonction',
      kSplit: 'Scission de', kMerger: 'Fusion de', kPred: 'Précédé par', kSucc: 'Successeur', histV: 'Parti / organisation', addHist: '+ Élément',
      ideoPh: 'Idéologie', addIdeo: '+ Idéologie', fPosition: 'Positionnement', posPh: 'ex. : Centre gauche', spec: 'Afficher le spectre visuel', specUse: 'Utiliser l’étiquette', axes: 'Champs social / économique séparés', fSocial: 'Positionnement social', fFiscal: 'Positionnement économique', fReligion: 'Religion',
      affT: 'Type d’affiliation', affN: 'Organisation', addAffil: '+ Affiliation', wingT: 'Organisation', wingN: 'Nom', addWing: '+ Organisation',
      fHq: 'Siège', fNews: 'Journal', fThink: 'Think tank', fMembers: 'Adhérents', fYear: 'Année',
      seatsHead: 'Titre de l’en-tête (vide = par défaut)', chamber: 'Chambre / assemblée', seats: 'Sièges', total: 'Total', addChamber: '+ Chambre', seatsColor: 'Couleur de la barre',
      customT: 'Libellé', customV: 'Contenu', addCustom: '+ Champ', kRow: 'Ligne', kHeader: 'En-tête', kFull: 'Texte large',
      elOn: 'Afficher les résultats électoraux dans l’infobox', elTitle: 'Titre (vide = par défaut)', addRow: '+ Ligne', addCol: '+ Colonne', delCol: 'Retirer la colonne',
      boxLang: 'Langue des libellés', width: 'Largeur de l’infobox', fontSize: 'Taille du texte', fsN: 'Vector 2022 (14,08 px)', fsS: 'Vector classique (12,32 px)', headStyle: 'Style de l’en-tête', hsFill: 'Rempli', hsBar: 'Bande', hsPlain: 'Neutre',
      headColor: 'Couleur de l’en-tête', headAuto: 'Utiliser la 1re couleur officielle', textColor: 'Texte de l’en-tête', tcAuto: 'Automatique', tcWhite: 'Blanc', tcBlack: 'Noir', showEmpty: 'Afficher les champs vides dans l’infobox', fontFam: 'Police', ffWiki: 'Sans-serif de Wikipédia', ffSys: 'Sans-serif du navigateur', ffSerif: 'Avec empattements',
      orderNote: 'Faites glisser par la poignée ⠿ ou utilisez les flèches. Décochez pour masquer ; « En-tête » ajoute une bande avec le titre de la section.', secHead: 'En-tête',
      markup: "Mise en forme : [[lien]], [[cible|texte]], '''gras''', ''italique''.", up: 'Monter', down: 'Descendre', drag: 'Glisser pour réordonner', del: 'Retirer',
      cleared: 'Infobox effacée. Ctrl+Z pour annuler.', presetLoaded: 'Exemple chargé. Ctrl+Z pour annuler.', copied: 'Copié.', copyFail: 'Appuyez sur Ctrl+C pour copier le texte sélectionné.', downloaded: 'Fichier téléchargé.', opened: 'Projet ouvert.', badJson: 'Fichier non valide.', fromLink: 'Projet chargé depuis le lien.',
      linkTitle: 'Lien de partage', linkNote: 'Tout le projet est contenu dans le lien lui-même (après le #). Rien n’est envoyé à un serveur.', linkImgs: 'Les grandes images envoyées ont été exclues du lien — utilisez « Enregistrer JSON » pour les conserver.', copy: 'Copier', close: 'Fermer', download: 'Télécharger', downloadTxt: 'Télécharger .txt', downloadHtml: 'Télécharger .html',
      htmlTitle: 'HTML de l’infobox', htmlNote: 'HTML autonome avec CSS intégré — à coller dans n’importe quelle page.', wikiTitle: 'Wikicode', wikiNote: 'Code pour le modèle {{Infobox political party}}. Les images doivent être importées séparément sur Wikimedia Commons.',
      pngTitle: 'Exporter PNG', pngNote: 'L’image contient uniquement l’infobox — ni éditeur, ni article.', resolution: 'Résolution', margin: 'Marge blanche', generating: 'Génération de l’image…', pngFail: 'Impossible de générer l’image dans ce navigateur.', pngCors: 'Une image chargée par URL n’a pas pu être incluse (le site source bloque CORS). Téléchargez-la et utilisez « Envoyer un fichier ».', copyImg: 'Copier l’image', imgCopied: 'Image copiée.', imgCopyFail: 'Ce navigateur ne peut pas copier d’images — utilisez Télécharger.', saveHint: 'Si le téléchargement ne fonctionne pas, faites un clic droit sur l’image et choisissez « Enregistrer l’image ».', imgErr: 'Impossible de lire l’image.',
      presetPick: 'Exemples…', presetBlank: 'Vierge', credit: 'Powered by Patheon Team',
      lead: S => leadFR(S), secHist: 'Histoire', secIdeo: 'Idéologie', secEl: 'Résultats électoraux', autosaveOff: 'Stockage local indisponible : utilisez Enregistrer JSON.'
    },
    box: {
      abbr: 'Sigle', founded: 'Fondation', dissolved: 'Dissolution', split: 'Scission de', merger: 'Fusion de', pred: 'Prédécesseur', succ: 'Successeur', hq: 'Siège', news: 'Journal', think: 'Think tank', members: 'Adhérents', ideology: 'Idéologie', position: 'Positionnement', social: 'Social', fiscal: 'Économique', religion: 'Religion', colors: 'Couleurs', colorsDf: 'Couleurs (de facto)', slogan: 'Devise', anthem: 'Hymne', seatsHead: 'Représentation', symbol: 'Symbole électoral', flag: 'Drapeau', website: 'Site web', country: 'Pays', elections: 'Résultats électoraux',
      s_abbr: 'Sigle', s_leaders: 'Direction', s_dates: 'Histoire', s_history: 'Filiation', s_org: 'Organisation', s_wings: 'Organisations associées', s_ideology: 'Idéologie', s_affil: 'Affiliations', s_colors: 'Identité', s_motto: 'Devise et hymne', s_seats: 'Représentation', s_symbols: 'Symbole et drapeau', s_custom: 'Champs personnalisés', s_elections: 'Résultats électoraux', s_web: 'Site web', s_country: 'Pays',
      leaderSug: ['Président', 'Présidente', 'Secrétaire général', 'Premier secrétaire', 'Vice-président', 'Fondateur', 'Porte-parole', 'Trésorier', 'Président du groupe parlementaire', 'Président du groupe au Sénat'],
      affSug: ['Affiliation nationale', 'Affiliation internationale', 'Affiliation européenne', 'Affiliation régionale', 'Groupe au Parlement européen', 'Coalition'],
      wingSug: ['Mouvement de jeunesse', 'Organisation étudiante', 'Organisation féminine', 'Organisation LGBT', 'Branche syndicale', 'Organisation des aînés'],
      chamSug: ['Assemblée nationale', 'Sénat', 'Conseils régionaux', 'Conseils départementaux', 'Parlement européen', 'Mairies'],
      pos: ['Extrême gauche', 'Gauche', 'Centre gauche', 'Centre', 'Centre droit', 'Droite', 'Extrême droite'], posExtra: ['Syncrétisme', 'Attrape-tout'],
      elCols: ['Élection', 'Voix', '%', 'Sièges', '+/–', 'Rang']
    }
  },
  ru: {
    ui: {
      skip: 'Перейти к редактору', tagline: 'редактор карточки политической партии', presets: 'Примеры', new: 'Очистить', open: 'Открыть', save: 'Сохранить JSON', share: 'Ссылка', html: 'HTML', wikitext: 'Викитекст', png: 'Экспорт PNG',
      tabEditor: 'Редактор', tabPreview: 'Просмотр', viewArticle: 'Статья', viewBox: 'Только карточка', zoom2: 'Масштаб 150 %', clickHint: 'Нажмите на строку карточки, чтобы изменить её.',
      undo: 'Отменить (Ctrl+Z)', redo: 'Повторить (Ctrl+Y)', theme: 'Светлая/тёмная тема', uiLang: 'Язык интерфейса',
      cBasic: 'Основные сведения', cImages: 'Логотип и изображения', cColors: 'Цвета', cLeaders: 'Руководство', cHist: 'История', cIdeo: 'Идеология и позиция', cAffil: 'Членство в объединениях', cWings: 'Крылья и организации', cOrg: 'Организация', cSeats: 'Представительство', cCustom: 'Свои поля', cEl: 'Результаты выборов', cLook: 'Оформление', cOrder: 'Порядок разделов',
      fName: 'Название партии', fNative: 'Название на родном языке', fAbbr: 'Сокращение', fCountry: 'Страна', fSlogan: 'Девиз / лозунг', fAnthem: 'Гимн', fFounded: 'Дата основания', fDissolved: 'Дата роспуска (необязательно)', fWebsite: 'Сайт',
      fLogo: 'Логотип', fFlag: 'Флаг партии', fSymbol: 'Избирательный символ', imgUrl: 'URL изображения (https://…)', imgUploaded: '(загруженный файл)', upload: 'Загрузить файл', remove: 'Удалить', size: 'Ширина', fullW: 'Во всю ширину', caption: 'Подпись', noImg: 'нет изображения',
      colorName: 'Название цвета', official: 'Официальный', defacto: 'Фактический', addColor: '+ Цвет', colorNote: 'Первый официальный цвет заливает заголовок (если в разделе «Оформление» не выбран другой).',
      leaderTitle: 'Должность', leaderName: 'Имя', addLeader: '+ Должность',
      kSplit: 'Откололась от', kMerger: 'Слияние', kPred: 'Предшественник', kSucc: 'Преемник', histV: 'Партия / организация', addHist: '+ Пункт',
      ideoPh: 'Идеология', addIdeo: '+ Идеология', fPosition: 'Политическая позиция', posPh: 'напр. Левоцентризм', spec: 'Показать шкалу спектра', specUse: 'Взять подпись', axes: 'Отдельно: социальная / экономическая', fSocial: 'Социальная позиция', fFiscal: 'Экономическая позиция', fReligion: 'Религия',
      affT: 'Тип членства', affN: 'Организация', addAffil: '+ Объединение', wingT: 'Крыло', wingN: 'Название', addWing: '+ Крыло',
      fHq: 'Штаб-квартира', fNews: 'Печатный орган', fThink: 'Аналитический центр', fMembers: 'Численность', fYear: 'Год',
      seatsHead: 'Заголовок (пусто = по умолчанию)', chamber: 'Палата / орган', seats: 'Места', total: 'Всего', addChamber: '+ Палата', seatsColor: 'Цвет полосы',
      customT: 'Подпись', customV: 'Содержимое', addCustom: '+ Поле', kRow: 'Строка', kHeader: 'Заголовок', kFull: 'Широкий текст',
      elOn: 'Показывать результаты выборов в карточке', elTitle: 'Заголовок (пусто = по умолчанию)', addRow: '+ Строка', addCol: '+ Столбец', delCol: 'Удалить столбец',
      boxLang: 'Язык подписей карточки', width: 'Ширина карточки', fontSize: 'Размер текста', fsN: 'Vector 2022 (14,08 px)', fsS: 'Классический Vector (12,32 px)', headStyle: 'Стиль заголовка', hsFill: 'Заливка', hsBar: 'Полоса', hsPlain: 'Нейтральный',
      headColor: 'Цвет заголовка', headAuto: 'Первый официальный цвет', textColor: 'Текст заголовка', tcAuto: 'Авто', tcWhite: 'Белый', tcBlack: 'Чёрный', showEmpty: 'Показывать пустые поля в карточке', fontFam: 'Шрифт', ffWiki: 'Sans-serif Википедии', ffSys: 'Sans-serif браузера', ffSerif: 'С засечками',
      orderNote: 'Перетаскивайте за ⠿ или используйте стрелки. Снимите флажок, чтобы скрыть раздел; «Заголовок» добавляет цветную полосу с названием раздела.', secHead: 'Заголовок',
      markup: "Разметка: [[ссылка]], [[цель|текст]], '''жирный''', ''курсив''.", up: 'Вверх', down: 'Вниз', drag: 'Перетащите, чтобы изменить порядок', del: 'Удалить',
      cleared: 'Карточка очищена. Ctrl+Z — отменить.', presetLoaded: 'Пример загружен. Ctrl+Z — отменить.', copied: 'Скопировано.', copyFail: 'Нажмите Ctrl+C, чтобы скопировать выделенный текст.', downloaded: 'Файл скачан.', opened: 'Проект открыт.', badJson: 'Неверный файл.', fromLink: 'Проект загружен по ссылке.',
      linkTitle: 'Ссылка для обмена', linkNote: 'Весь проект хранится в самой ссылке (после #). Ничего не отправляется на сервер.', linkImgs: 'Большие загруженные изображения не вошли в ссылку — используйте «Сохранить JSON».', copy: 'Копировать', close: 'Закрыть', download: 'Скачать', downloadTxt: 'Скачать .txt', downloadHtml: 'Скачать .html',
      htmlTitle: 'HTML карточки', htmlNote: 'Самостоятельный HTML со встроенным CSS — вставьте на любую страницу.', wikiTitle: 'Викитекст', wikiNote: 'Код для шаблона {{Infobox political party}}. Изображения нужно отдельно загрузить на Викисклад.',
      pngTitle: 'Экспорт PNG', pngNote: 'На изображении только карточка — без редактора и статьи.', resolution: 'Разрешение', margin: 'Белые поля', generating: 'Создание изображения…', pngFail: 'Не удалось создать изображение в этом браузере.', pngCors: 'Изображение по URL не удалось включить (сайт-источник блокирует CORS). Скачайте его и используйте «Загрузить файл».', copyImg: 'Копировать изображение', imgCopied: 'Изображение скопировано.', imgCopyFail: 'Этот браузер не умеет копировать изображения — используйте «Скачать».', saveHint: 'Если скачивание не работает, нажмите на изображение правой кнопкой и выберите «Сохранить изображение».', imgErr: 'Не удалось прочитать изображение.',
      presetPick: 'Примеры…', presetBlank: 'Пустая', credit: 'Powered by Patheon Team',
      lead: S => leadRU(S), secHist: 'История', secIdeo: 'Идеология', secEl: 'Участие в выборах', autosaveOff: 'Локальное хранилище недоступно: используйте «Сохранить JSON».'
    },
    box: {
      abbr: 'Сокращение', founded: 'Дата основания', dissolved: 'Дата роспуска', split: 'Откололась от', merger: 'Слияние', pred: 'Предшественник', succ: 'Преемник', hq: 'Штаб-квартира', news: 'Печатный орган', think: 'Аналитический центр', members: 'Численность членов', ideology: 'Идеология', position: 'Политическая позиция', social: 'Социальная', fiscal: 'Экономическая', religion: 'Религия', colors: 'Цвета', colorsDf: 'Цвета (фактические)', slogan: 'Девиз', anthem: 'Гимн', seatsHead: 'Места', symbol: 'Избирательный символ', flag: 'Флаг партии', website: 'Сайт', country: 'Страна', elections: 'Результаты выборов',
      s_abbr: 'Сокращение', s_leaders: 'Руководство', s_dates: 'История', s_history: 'Преемственность', s_org: 'Организация', s_wings: 'Крылья', s_ideology: 'Идеология', s_affil: 'Членство в объединениях', s_colors: 'Символика', s_motto: 'Девиз и гимн', s_seats: 'Места', s_symbols: 'Символ и флаг', s_custom: 'Свои поля', s_elections: 'Результаты выборов', s_web: 'Сайт', s_country: 'Страна',
      leaderSug: ['Лидер', 'Председатель', 'Генеральный секретарь', 'Заместитель председателя', 'Основатель', 'Пресс-секретарь', 'Казначей', 'Руководитель фракции', 'Руководитель фракции в Совете Федерации'],
      affSug: ['Национальное объединение', 'Международное объединение', 'Европейская партия', 'Региональное объединение', 'Группа в Европарламенте', 'Коалиция'],
      wingSug: ['Молодёжное крыло', 'Студенческое крыло', 'Женское крыло', 'ЛГБТ-крыло', 'Профсоюзное крыло', 'Ветеранское крыло'],
      chamSug: ['Государственная дума', 'Совет Федерации', 'Региональные парламенты', 'Губернаторы', 'Палата представителей', 'Европейский парламент'],
      pos: ['Ультралевые', 'Левые', 'Левоцентризм', 'Центр', 'Правоцентризм', 'Правые', 'Ультраправые'], posExtra: ['Синкретизм', 'Всеохватная партия'],
      elCols: ['Выборы', 'Голоса', '%', 'Места', '+/–', 'Место']
    }
  }
};
const LANGS = Object.keys(I18N);
const LANG_OPTS = [['pt', 'Português'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['ru', 'Русский']];
const ui = { lang: 'pt', view: 'article', zoom: false, m: 'ed', open: { basic: true, images: true, colors: true }, imgTarget: null };
const t = k => (I18N[ui.lang].ui[k] ?? I18N.pt.ui[k] ?? k);
const B = () => I18N[S.boxLang] ? I18N[S.boxLang].box : I18N.pt.box;
const bl = k => B()[k] ?? I18N.pt.box[k] ?? k;

/* frases de abertura do artigo de exemplo */
const joinList = (a, and) => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' ' + and + ' ' + a[a.length - 1];
const leadParts = S => ({ name: `<b>${inl(S.name || '…')}</b>`, abbr: has(S.abbr) ? ` (<b>${inl(S.abbr)}</b>)` : '', ide: S.ideo.filter(x => has(x.v)).map(x => inl(x.v).toLowerCase()), pos: has(S.pos.text) ? inl(S.pos.text).toLowerCase() : '' });
function leadPT(S) { const p = leadParts(S), d = has(S.dissolved);
  let s = `${p.name}${p.abbr} ${d ? 'foi' : 'é'} um partido político${has(S.country) ? ' de ' + inl(S.country) : ''}${has(S.founded) ? ', fundado em ' + inl(S.founded) : ''}${d ? ' e dissolvido em ' + inl(S.dissolved) : ''}.`;
  if (p.ide.length) s += ` ${d ? 'Defendia' : 'Defende'} ${joinList(p.ide, 'e')}${p.pos ? ` e ${d ? 'situava-se' : 'situa-se'} na posição de ${p.pos} do espectro político` : ''}.`;
  else if (p.pos) s += ` ${d ? 'Situava-se' : 'Situa-se'} na posição de ${p.pos} do espectro político.`;
  return s; }
function leadEN(S) { const p = leadParts(S), d = has(S.dissolved);
  let s = `${p.name}${p.abbr} ${d ? 'was' : 'is'} a political party${has(S.country) ? ' in ' + inl(S.country) : ''}${has(S.founded) ? ', founded on ' + inl(S.founded) : ''}${d ? ' and dissolved on ' + inl(S.dissolved) : ''}.`;
  if (p.ide.length) s += ` It ${d ? 'advocated' : 'advocates'} ${joinList(p.ide, 'and')}${p.pos ? ` and ${d ? 'was' : 'is'} positioned at the ${p.pos} of the political spectrum` : ''}.`;
  else if (p.pos) s += ` It ${d ? 'was' : 'is'} positioned at the ${p.pos} of the political spectrum.`;
  return s; }
function leadES(S) { const p = leadParts(S), d = has(S.dissolved);
  let s = `${p.name}${p.abbr} ${d ? 'fue' : 'es'} un partido político${has(S.country) ? ' de ' + inl(S.country) : ''}${has(S.founded) ? ', fundado el ' + inl(S.founded) : ''}${d ? ' y disuelto el ' + inl(S.dissolved) : ''}.`;
  if (p.ide.length) s += ` ${d ? 'Defendía' : 'Defiende'} ${joinList(p.ide, 'y')}${p.pos ? ` y se ${d ? 'situaba' : 'sitúa'} en la ${p.pos} del espectro político` : ''}.`;
  else if (p.pos) s += ` Se ${d ? 'situaba' : 'sitúa'} en la ${p.pos} del espectro político.`;
  return s; }

const frAt = x => { const v = x.replace(/<[^>]*>/g, ''); return /^[aeéèêiîouyh]/i.test(v) ? 'à l’' + x : /^centre/i.test(v) ? 'au ' + x : 'à ' + x; };
function leadFR(S) { const p = leadParts(S), d = has(S.dissolved);
  let s = `${p.name}${p.abbr} ${d ? 'était' : 'est'} un parti politique${has(S.country) ? ' de ' + inl(S.country) : ''}${has(S.founded) ? ', fondé le ' + inl(S.founded) : ''}${d ? ' et dissous le ' + inl(S.dissolved) : ''}.`;
  if (p.ide.length) s += ` Il ${d ? 'défendait' : 'défend'} ${joinList(p.ide, 'et')}${p.pos ? ` et ${d ? 'se situait' : 'se situe'} ${frAt(p.pos)} de l’échiquier politique` : ''}.`;
  else if (p.pos) s += ` Il ${d ? 'se situait' : 'se situe'} ${frAt(p.pos)} de l’échiquier politique.`;
  return s; }
function leadRU(S) { const p = leadParts(S), d = has(S.dissolved);
  let s = `${p.name}${p.abbr} — ${d ? 'бывшая ' : ''}политическая партия${has(S.country) ? ' (' + inl(S.country) + ')' : ''}${has(S.founded) ? ', основана ' + inl(S.founded) : ''}${d ? ', распущена ' + inl(S.dissolved) : ''}.`;
  if (p.ide.length) s += ` Идеология: ${joinList(p.ide, 'и')}${p.pos ? `; политическая позиция — ${p.pos}` : ''}.`;
  else if (p.pos) s += ` Политическая позиция — ${p.pos}.`;
  return s; }

/* ---------- 3. CSS da infobox ----------
   Fonte única de verdade: injetado na página (preview e PNG) e embutido no
   HTML exportado. Valores espelham o Module:Infobox da Wikipedia
   (borda #a2a9b1, fundo #f8f9fa, texto #202122, links #3366cc, border-spacing 3px). */
const BOX_CSS = `
.infobox.pbx{border:1px solid #a2a9b1;border-spacing:3px;border-collapse:separate;background-color:#f8f9fa;color:#202122;margin:0;padding:.2em;font-size:var(--fs,14.08px);line-height:1.5em;width:var(--w,22em);text-align:left;font-weight:normal;font-style:normal;font-family:var(--ff,sans-serif);clear:right}
.infobox.pbx,.infobox.pbx *{box-sizing:content-box}
.infobox.pbx th,.infobox.pbx td{vertical-align:top;text-align:left;padding:.2em}
.infobox.pbx th{font-weight:bold}
.infobox.pbx .ib-label{padding-right:.6em}
.infobox.pbx .ib-above{font-size:125%;font-weight:bold;text-align:center;vertical-align:middle;line-height:1.3em;padding:.3em .2em}
.infobox.pbx .ib-above.fill{background-color:var(--pc);color:var(--pct)}
.infobox.pbx .ib-sub{text-align:center;font-weight:normal}
.infobox.pbx .ib-band{padding:0;height:6px;line-height:6px;font-size:1px;background-color:var(--pc)}
.infobox.pbx .ib-header{text-align:center;vertical-align:middle;background-color:var(--ph,var(--pc));color:var(--pht,var(--pct))}
.infobox.pbx .ib-full{text-align:center}
.infobox.pbx .ib-full.left{text-align:left}
.infobox.pbx .ib-image{text-align:center;line-height:1.4em}
.infobox.pbx .ib-image img{max-width:100%;height:auto;vertical-align:middle}
.infobox.pbx .ib-cap{font-size:95%;line-height:1.4em;padding-top:.2em}
.infobox.pbx .lnk{color:#3366cc}
.infobox.pbx .plainlist ul{margin:0;padding:0;list-style:none}
.infobox.pbx .plainlist li{margin:0;padding:0}
.infobox.pbx .ib-cb{display:inline-block;width:1.5em;height:1em;border:1px solid darkgray;vertical-align:-.15em;margin-right:.35em}
.infobox.pbx .ib-ch{font-weight:bold;text-align:center}
.infobox.pbx .ib-bar{position:relative;border:1px solid #c0c090;background-color:#f0f0f0;height:1.5em;margin:.1em 0 .2em;overflow:hidden}
.infobox.pbx .ib-bar .ib-fill{position:absolute;left:0;top:0;bottom:0}
.infobox.pbx .ib-bar .ib-num{position:absolute;left:0;right:0;top:0;text-align:center;line-height:1.5em;color:#202122}
.infobox.pbx .ib-spec{position:relative;height:.7em;margin:.35em .2em .25em;border:1px solid #a2a9b1;background:linear-gradient(90deg,#b5001b 0%,#e8707a 22%,#f2f2f2 50%,#6f8fd8 78%,#0b2f8f 100%)}
.infobox.pbx .ib-spec .ib-mark{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-2px;background:#202122;border:1px solid #fff}
.infobox.pbx .ib-el{border-collapse:collapse;width:100%;font-size:92%;line-height:1.35em;background:#fff}
.infobox.pbx .ib-el th,.infobox.pbx .ib-el td{border:1px solid #a2a9b1;padding:.15em .3em;text-align:center;vertical-align:middle}
.infobox.pbx .ib-el th{background-color:#eaecf0}
.infobox.pbx .ib-empty{color:#72777d}
`;

/* ---------- 4. estado ---------- */
const SECTIONS = ['abbr', 'leaders', 'dates', 'history', 'org', 'wings', 'ideology', 'affil', 'colors', 'motto', 'seats', 'symbols', 'custom', 'elections', 'web', 'country'];
const HEAD_DEFAULT = { seats: true, symbols: true, elections: true, web: true };
const SEC_CARD = { abbr: 'basic', leaders: 'leaders', dates: 'basic', history: 'hist', org: 'org', wings: 'wings', ideology: 'ideo', affil: 'affil', colors: 'colors', motto: 'basic', seats: 'seats', symbols: 'images', custom: 'custom', elections: 'el', web: 'basic', country: 'basic', title: 'basic', logo: 'images' };

function blank(lang = ui.lang) {
  return {
    app: 'partybox-forge', v: 2, boxLang: lang,
    name: '', native: '', abbr: '', country: '', slogan: '', anthem: '', founded: '', dissolved: '', website: '',
    logo: { src: '', w: 200, full: false, cap: '' }, flag: { src: '', w: 160, full: false, cap: '' }, symbol: { src: '', w: 110, full: false, cap: '' },
    colors: [], leaders: [], hist: [], ideo: [],
    pos: { text: '', spec: false, val: 0, axes: false, social: '', fiscal: '' },
    affil: [], wings: [],
    org: { hq: '', news: '', think: '', members: '', year: '', religion: '' },
    seatsHead: '', seats: [], custom: [],
    el: { on: false, title: '', cols: [...(I18N[lang] || I18N.pt).box.elCols], rows: [] },
    look: { w: 22, fs: 'n', hs: 'fill', hc: '', tc: 'auto', empty: false, ff: 'wiki' },
    order: SECTIONS.map(id => ({ id, on: true, head: !!HEAD_DEFAULT[id] }))
  };
}

/* completa campos ausentes (projetos antigos, links, JSON importado) */
function normalize(o) {
  const b = blank(o && I18N[o.boxLang] ? o.boxLang : ui.lang);
  if (!o || typeof o !== 'object') return b;
  const out = Object.assign(b, o);
  for (const k of ['logo', 'flag', 'symbol', 'pos', 'org', 'el', 'look']) out[k] = Object.assign(blank(out.boxLang)[k], o[k] || {});
  for (const k of ['colors', 'leaders', 'hist', 'ideo', 'affil', 'wings', 'seats', 'custom']) out[k] = Array.isArray(o[k]) ? o[k].map(x => Object.assign({ id: uid() }, x)) : [];
  if (!Array.isArray(out.el.cols) || !out.el.cols.length) out.el.cols = [...B0(out).elCols];
  if (!Array.isArray(out.el.rows)) out.el.rows = [];
  out.el.rows = out.el.rows.map(r => out.el.cols.map((_, i) => String((r || [])[i] ?? '')));
  const ord = Array.isArray(o.order) ? o.order.filter(x => x && SECTIONS.includes(x.id)) : [];
  for (const id of SECTIONS) if (!ord.some(x => x.id === id)) ord.push({ id, on: true, head: !!HEAD_DEFAULT[id] });
  out.order = ord.map(x => ({ id: x.id, on: x.on !== false, head: !!x.head }));
  out.look.w = Math.min(36, Math.max(16, +out.look.w || 22));
  return out;
}
const B0 = s => (I18N[s.boxLang] || I18N.pt).box;

/* ---------- exemplos fictícios (com logos SVG originais) ---------- */
const L3 = o => o[ui.lang] ?? o.pt;
const LOGOS = {
  aurora: svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 130"><g stroke="#e4572e" stroke-width="8" stroke-linecap="round"><line x1="110" y1="8" x2="110" y2="30"/><line x1="52" y1="30" x2="66" y2="46"/><line x1="168" y1="30" x2="154" y2="46"/><line x1="22" y1="74" x2="42" y2="78"/><line x1="198" y1="74" x2="178" y2="78"/></g><path d="M50 92a60 60 0 0 1 120 0z" fill="#e4572e"/><rect x="18" y="96" width="184" height="6" fill="#7a1f0b"/><text x="110" y="126" font-family="Georgia,serif" font-size="25" font-weight="700" text-anchor="middle" fill="#7a1f0b" letter-spacing="3">AURORA</text></svg>`),
  liberal: svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><circle cx="100" cy="62" r="56" fill="#1f4e9e"/><polygon points="100,22 111,52 143,52 117,71 127,102 100,83 73,102 83,71 57,52 89,52" fill="#fff"/><path d="M44 62a56 56 0 0 0 112 0" fill="none" stroke="#f2c230" stroke-width="7"/><text x="100" y="144" font-family="Helvetica,Arial,sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="#1f4e9e" letter-spacing="6">ULC</text></svg>`),
  verde: svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><circle cx="128" cy="48" r="30" fill="#f3c623"/><path d="M40 118C40 58 90 26 160 30 156 96 116 124 56 122z" fill="#2e8b57"/><path d="M48 120C80 92 108 70 146 42" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><text x="100" y="146" font-family="Helvetica,Arial,sans-serif" font-size="22" font-weight="700" text-anchor="middle" fill="#1d5e3a" letter-spacing="2">VERDES</text></svg>`),
  auroraFlag: svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100"><rect width="150" height="100" fill="#e4572e"/><rect y="66" width="150" height="34" fill="#7a1f0b"/><path d="M45 66a30 30 0 0 1 60 0z" fill="#ffd166"/></svg>`)
};
const PRESETS = {
  aurora: () => Object.assign(blank(), {
    name: L3({ pt: 'Partido da Aurora Democrática', en: 'Democratic Dawn Party', es: 'Partido de la Aurora Democrática', fr: 'Parti de l’Aube démocratique', ru: 'Партия Демократического рассвета' }), native: 'Partido da Aurora Democrática', abbr: 'PAD',
    country: L3({ pt: '[[República de Valdora|Valdora]]', ru: '[[Республика Валдора|Валдора]]' }), slogan: L3({ pt: '"Um novo dia para todos"', en: '"A new day for everyone"', es: '"Un nuevo día para todos"', fr: '« Un jour nouveau pour tous »', ru: '«Новый день для всех»' }), anthem: '"Hino da Alvorada"',
    founded: L3({ pt: '14 de março de 1979', en: '14 March 1979', es: '14 de marzo de 1979', fr: '14 mars 1979', ru: '14 марта 1979 года' }), website: 'aurora.example.org',
    logo: { src: LOGOS.aurora, w: 200, full: false, cap: '' }, flag: { src: LOGOS.auroraFlag, w: 150, full: false, cap: '' }, symbol: { src: '', w: 110, full: false, cap: '' },
    colors: [{ id: uid(), hex: '#e4572e', name: L3({ pt: 'Laranja-aurora', en: 'Dawn orange', es: 'Naranja aurora', fr: 'Orange aurore', ru: 'Оранжевый рассвет' }), kind: 'o' }, { id: uid(), hex: '#7a1f0b', name: L3({ pt: 'Grená', en: 'Maroon', es: 'Granate', fr: 'Bordeaux', ru: 'Бордовый' }), kind: 'o' }],
    leaders: [[L3({ pt: 'Presidente', en: 'President', es: 'Presidenta', fr: 'Présidente', ru: 'Председатель' }), '[[Helena Varga]]'], [L3({ pt: 'Secretário-geral', en: 'General Secretary', es: 'Secretario general', fr: 'Secrétaire général', ru: 'Генеральный секретарь' }), '[[Otávio Brandt]]'], [L3({ pt: 'Líder na Câmara', en: 'Parliamentary leader', es: 'Portavoz parlamentario', fr: 'Président du groupe parlementaire', ru: 'Руководитель фракции' }), '[[Marina Coelho]]'], [L3({ pt: 'Fundador', en: 'Founder', es: 'Fundador', fr: 'Fondateur', ru: 'Основатель' }), '[[Rui Albuquerque]]']].map(([t, n]) => ({ id: uid(), t, n })),
    hist: [{ id: uid(), k: 'merger', v: '[[Movimento Trabalhista Valdorense]]' }, { id: uid(), k: 'merger', v: '[[União Cívica Progressista]]' }],
    ideo: [L3({ pt: '[[Social-democracia]]', en: '[[Social democracy]]', es: '[[Socialdemocracia]]', fr: '[[Social-démocratie]]', ru: '[[Социал-демократия]]' }), L3({ pt: '[[Progressismo]]', en: '[[Progressivism]]', es: '[[Progresismo]]', fr: '[[Progressisme]]', ru: '[[Прогрессивизм]]' }), L3({ pt: '[[Pró-europeísmo|Integração regional]]', en: '[[Regionalism|Regional integration]]', es: '[[Integración regional]]', fr: '[[Intégration régionale]]', ru: '[[Региональная интеграция]]' })].map(v => ({ id: uid(), v })),
    pos: { text: L3({ pt: '[[Centro-esquerda]]', en: '[[Centre-left politics|Centre-left]]', es: '[[Centroizquierda]]', fr: '[[Centre gauche]]', ru: '[[Левоцентризм]]' }), spec: true, val: -1, axes: false, social: '', fiscal: '' },
    affil: [[L3({ pt: 'Afiliação nacional', en: 'National affiliation', es: 'Afiliación nacional', fr: 'Affiliation nationale', ru: 'Национальное объединение' }), '[[Frente Ampla Valdorense]]'], [L3({ pt: 'Afiliação internacional', en: 'International affiliation', es: 'Afiliación internacional', fr: 'Affiliation internationale', ru: 'Международное объединение' }), '[[Aliança Progressista Global]]']].map(([t, n]) => ({ id: uid(), t, n })),
    wings: [[L3({ pt: 'Ala jovem', en: 'Youth wing', es: 'Organización juvenil', fr: 'Mouvement de jeunesse', ru: 'Молодёжное крыло' }), '[[Juventude Aurora]]'], [L3({ pt: 'Ala feminina', en: "Women's wing", es: 'Ala femenina', fr: 'Organisation féminine', ru: 'Женское крыло' }), '[[Mulheres da Aurora]]']].map(([t, n]) => ({ id: uid(), t, n })),
    org: { hq: L3({ pt: 'Rua da Alvorada, 1979\n[[Porto Real]], Valdora', en: '1979 Dawn Street\n[[Porto Real]], Valdora', es: 'Calle de la Alborada, 1979\n[[Porto Real]], Valdora', fr: '1979, rue de l’Aube\n[[Porto Real]], Valdora', ru: 'ул. Рассвета, 1979\n[[Порту-Реал]], Валдора' }), news: "''[[A Manhã]]''", think: '[[Instituto Alvorada]]', members: '412 380', year: '2024', religion: '' },
    seats: [[L3({ pt: 'Câmara dos Deputados', en: 'Chamber of Deputies', es: 'Cámara de Diputados', fr: 'Chambre des députés', ru: 'Палата депутатов' }), 112, 400], [L3({ pt: 'Senado', en: 'Senate', es: 'Senado', fr: 'Sénat', ru: 'Сенат' }), 21, 81], [L3({ pt: 'Governos regionais', en: 'Regional governments', es: 'Gobiernos regionales', fr: 'Gouvernements régionaux', ru: 'Региональные правительства' }), 6, 18]].map(([t, s, n]) => ({ id: uid(), t, s, n })),
    el: { on: true, title: '', cols: [...I18N[ui.lang].box.elCols], rows: [['2014', '8 912 004', '24,1', '96', '—', '2º'], ['2018', '9 455 120', '25,7', '104', '▲ 8', '2º'], ['2022', '10 310 877', '27,9', '112', '▲ 8', '1º']] }
  }),
  liberal: () => Object.assign(blank(), {
    name: L3({ pt: 'União Liberal Conservadora', en: 'Liberal Conservative Union', es: 'Unión Liberal Conservadora', fr: 'Union libérale-conservatrice', ru: 'Либерально-консервативный союз' }), native: 'Liberaal-Konservatiewe Unie', abbr: 'ULC',
    country: L3({ pt: '[[Nordmark]]', ru: '[[Нордмарк]]' }), slogan: L3({ pt: '"Liberdade com responsabilidade"', en: '"Freedom with responsibility"', es: '"Libertad con responsabilidad"', fr: '« Liberté et responsabilité »', ru: '«Свобода с ответственностью»' }),
    founded: L3({ pt: '2 de junho de 1946', en: '2 June 1946', es: '2 de junio de 1946', fr: '2 juin 1946', ru: '2 июня 1946 года' }), website: 'ulc.example.net',
    logo: { src: LOGOS.liberal, w: 160, full: false, cap: '' },
    colors: [{ id: uid(), hex: '#1f4e9e', name: L3({ pt: 'Azul', en: 'Blue', es: 'Azul', fr: 'Bleu', ru: 'Синий' }), kind: 'o' }, { id: uid(), hex: '#f2c230', name: L3({ pt: 'Dourado', en: 'Gold', es: 'Dorado', fr: 'Or', ru: 'Золотой' }), kind: 'o' }],
    leaders: [[L3({ pt: 'Líder', en: 'Leader', es: 'Líder', fr: 'Chef', ru: 'Лидер' }), '[[Anneke de Vries]]'], [L3({ pt: 'Vice-líder', en: 'Deputy Leader', es: 'Vicelíder', fr: 'Chef adjoint', ru: 'Заместитель лидера' }), '[[Pieter Smit]]'], [L3({ pt: 'Presidente', en: 'Chairperson', es: 'Presidente', fr: 'Président', ru: 'Председатель' }), '[[Johan Kruger]]']].map(([t, n]) => ({ id: uid(), t, n })),
    hist: [{ id: uid(), k: 'pred', v: '[[Partido Nacional Liberal|Partido Nacional Liberal (1901–1946)]]' }],
    ideo: [L3({ pt: '[[Liberal-conservadorismo]]', en: '[[Liberal conservatism]]', es: '[[Liberalismo conservador]]', fr: '[[Libéral-conservatisme]]', ru: '[[Либеральный консерватизм]]' }), L3({ pt: '[[Liberalismo econômico]]', en: '[[Economic liberalism]]', es: '[[Liberalismo económico]]', fr: '[[Libéralisme économique]]', ru: '[[Экономический либерализм]]' }), L3({ pt: '[[Democracia cristã]]', en: '[[Christian democracy]]', es: '[[Democracia cristiana]]', fr: '[[Démocratie chrétienne]]', ru: '[[Христианская демократия]]' })].map(v => ({ id: uid(), v })),
    pos: { text: L3({ pt: '[[Centro-direita]]', en: '[[Centre-right politics|Centre-right]]', es: '[[Centroderecha]]', fr: '[[Centre droit]]', ru: '[[Правоцентризм]]' }), spec: false, val: 1, axes: true, social: L3({ pt: 'Conservadora', en: 'Conservative', es: 'Conservadora', fr: 'Conservatrice', ru: 'Консервативная' }), fiscal: L3({ pt: 'Liberal', en: 'Liberal', es: 'Liberal', fr: 'Libérale', ru: 'Либеральная' }) },
    affil: [[L3({ pt: 'Afiliação europeia', en: 'European affiliation', es: 'Afiliación europea', fr: 'Affiliation européenne', ru: 'Европейская партия' }), '[[Partido Popular Continental]]'], [L3({ pt: 'Afiliação internacional', en: 'International affiliation', es: 'Afiliación internacional', fr: 'Affiliation internationale', ru: 'Международное объединение' }), '[[União Democrática Internacional]]']].map(([t, n]) => ({ id: uid(), t, n })),
    wings: [[L3({ pt: 'Ala jovem', en: 'Youth wing', es: 'Organización juvenil', fr: 'Mouvement de jeunesse', ru: 'Молодёжное крыло' }), '[[Jovens Liberais]]']].map(([t, n]) => ({ id: uid(), t, n })),
    org: { hq: '[[Hofstad]]', news: '', think: '[[Fundação Van Leeuwen]]', members: '96 200', year: '2023', religion: '' },
    seats: [[L3({ pt: 'Parlamento', en: 'Parliament', es: 'Parlamento', fr: 'Parlement', ru: 'Парламент' }), 58, 150], [L3({ pt: 'Senado', en: 'Senate', es: 'Senado', fr: 'Sénat', ru: 'Сенат' }), 19, 75]].map(([t, s, n]) => ({ id: uid(), t, s, n })),
    look: { w: 22, fs: 'n', hs: 'bar', hc: '', tc: 'auto', empty: false, ff: 'wiki' }
  }),
  verde: () => Object.assign(blank(), {
    name: L3({ pt: 'Aliança Verde Federal', en: 'Federal Green Alliance', es: 'Alianza Verde Federal', fr: 'Alliance verte fédérale', ru: 'Федеральный зелёный альянс' }), abbr: 'AVF',
    country: L3({ pt: '[[Confederação de Isárnia|Isárnia]]', ru: '[[Конфедерация Исарния|Исарния]]' }), founded: L3({ pt: '22 de abril de 1990', en: '22 April 1990', es: '22 de abril de 1990', fr: '22 avril 1990', ru: '22 апреля 1990 года' }), website: 'verdes.example.org',
    logo: { src: LOGOS.verde, w: 150, full: false, cap: '' },
    colors: [{ id: uid(), hex: '#2e8b57', name: L3({ pt: 'Verde', en: 'Green', es: 'Verde', fr: 'Vert', ru: 'Зелёный' }), kind: 'o' }, { id: uid(), hex: '#f3c623', name: L3({ pt: 'Amarelo-girassol', en: 'Sunflower yellow', es: 'Amarillo girasol', fr: 'Jaune tournesol', ru: 'Подсолнечно-жёлтый' }), kind: 'd' }],
    leaders: [[L3({ pt: 'Co-porta-vozes', en: 'Co-spokespeople', es: 'Coportavoces', fr: 'Coporte-parole', ru: 'Сопредседатели' }), '[[Lena Østergaard]]<br />[[Tomás Ilić]]']].map(([t, n]) => ({ id: uid(), t, n })),
    hist: [{ id: uid(), k: 'split', v: '[[Partido Socialista de Isárnia]]' }],
    ideo: [L3({ pt: '[[Política verde]]', en: '[[Green politics]]', es: '[[Política verde]]', fr: '[[Écologie politique]]', ru: '[[Зелёная политика]]' }), L3({ pt: '[[Ecologismo]]', en: '[[Environmentalism]]', es: '[[Ecologismo]]', fr: '[[Environnementalisme]]', ru: '[[Энвайронментализм]]' }), L3({ pt: '[[Federalismo]]', en: '[[Federalism]]', es: '[[Federalismo]]', fr: '[[Fédéralisme]]', ru: '[[Федерализм]]' })].map(v => ({ id: uid(), v })),
    pos: { text: L3({ pt: '[[Centro-esquerda]] a [[esquerda]]', en: '[[Centre-left]] to [[left-wing]]', es: '[[Centroizquierda]] a [[izquierda]]', fr: '[[Centre gauche]] à [[gauche]]', ru: 'От [[левоцентризм]]а до [[Левые|левых]]' }), spec: true, val: -1.5, axes: false, social: '', fiscal: '' },
    affil: [[L3({ pt: 'Afiliação internacional', en: 'International affiliation', es: 'Afiliación internacional', fr: 'Affiliation internationale', ru: 'Международное объединение' }), '[[Verdes Globais]]']].map(([t, n]) => ({ id: uid(), t, n })),
    wings: [[L3({ pt: 'Ala jovem', en: 'Youth wing', es: 'Organización juvenil', fr: 'Mouvement de jeunesse', ru: 'Молодёжное крыло' }), '[[Jovens Verdes]]']].map(([t, n]) => ({ id: uid(), t, n })),
    org: { hq: '[[Velmora]]', news: '', think: '', members: '31 450', year: '2025', religion: '' },
    seats: [[L3({ pt: 'Assembleia Federal', en: 'Federal Assembly', es: 'Asamblea Federal', fr: 'Assemblée fédérale', ru: 'Федеральное собрание' }), 17, 200], [L3({ pt: 'Conselho dos Cantões', en: 'Council of Cantons', es: 'Consejo de Cantones', fr: 'Conseil des cantons', ru: 'Совет кантонов' }), 3, 46]].map(([t, s, n]) => ({ id: uid(), t, s, n })),
    custom: [{ id: uid(), k: 'row', t: L3({ pt: 'Mascote', en: 'Mascot', es: 'Mascota', fr: 'Mascotte', ru: 'Талисман' }), v: L3({ pt: 'Ouriço', en: 'Hedgehog', es: 'Erizo', fr: 'Hérisson', ru: 'Ёж' }) }]
  })
};
const PRESET_NAMES = { aurora: 'Partido da Aurora Democrática (PAD)', liberal: 'União Liberal Conservadora (ULC)', verde: 'Aliança Verde Federal (AVF)' };

let S = blank();

/* ---------- 5. renderização da caixa ---------- */
function headColor() { if (normHex(S.look.hc)) return normHex(S.look.hc); const c = S.colors.find(x => x.kind !== 'd' && normHex(x.hex)) || S.colors.find(x => normHex(x.hex)); return c ? normHex(c.hex) : '#c8ccd1'; }
function hasPartyColor() { return !!normHex(S.look.hc) || S.colors.some(x => normHex(x.hex)); }
function headText() { return S.look.tc === 'auto' ? autoText(headColor()) : S.look.tc; }
const FONTS = { wiki: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Lato,Helvetica,Arial,sans-serif', sys: 'sans-serif', serif: '"Linux Libertine",Georgia,"Times New Roman",serif' };

/* monta a <table> completa. live=true acrescenta atributos de clique para o preview */
function boxHTML(live = false) {
  const E = S.look.empty, rows = [];
  const go = k => live ? ` data-go="${k}"` : '';
  const empty = '<span class="ib-empty">&nbsp;</span>';
  const row = (label, data, k) => { if (!has(data) && !E) return; rows.push(`<tr${go(k)}><th scope="row" class="ib-label">${label}</th><td class="ib-data">${has(data) ? data : empty}</td></tr>`); };
  const full = (html, k, cls = '') => rows.push(`<tr${go(k)}><td colspan="2" class="ib-full ${cls}">${html}</td></tr>`);
  const header = (text, k) => rows.push(`<tr${go(k)}><th colspan="2" class="ib-header">${text}</th></tr>`);
  const plain = a => a.length > 1 ? `<div class="plainlist"><ul>${a.map(x => `<li>${x}</li>`).join('')}</ul></div>` : (a[0] || '');
  const img = (o, alt) => { const src = safeSrc(o.src); if (!src) return ''; const st = o.full ? 'width:100%' : `width:${Math.max(20, +o.w || 200)}px`; return `<img src="${src}" alt="${esc(alt)}" style="${st};max-width:100%">${has(o.cap) ? `<div class="ib-cap">${inl(o.cap)}</div>` : ''}`; };
  const hs = S.look.hs;

  /* topo: nome, faixa, nome nativo, logo */
  rows.push(`<tr${go('title')}><th colspan="2" class="ib-above${hs === 'fill' ? ' fill' : ''}">${inl(S.name) || '&nbsp;'}</th></tr>`);
  if (hs === 'bar' && hasPartyColor()) rows.push(`<tr${go('title')}><td colspan="2" class="ib-band"></td></tr>`);
  if (has(S.native)) rows.push(`<tr${go('title')}><td colspan="2" class="ib-sub">${inl(S.native)}</td></tr>`);
  const logo = img(S.logo, S.name);
  if (logo) rows.push(`<tr${go('logo')}><td colspan="2" class="ib-image">${logo}</td></tr>`);

  const R = {
    abbr: () => row(bl('abbr'), inl(S.abbr), 'abbr'),
    leaders: () => S.leaders.forEach(x => (has(x.n) || E) && row(inl(x.t) || '&nbsp;', inl(x.n), 'leaders')),
    dates: () => { row(bl('founded'), inl(S.founded), 'dates'); if (has(S.dissolved)) row(bl('dissolved'), inl(S.dissolved), 'dates'); },
    history: () => ['split', 'merger', 'pred', 'succ'].forEach(k => { const a = S.hist.filter(x => x.k === k && has(x.v)).map(x => inl(x.v)); if (a.length) row(bl(k), a.join('<br>'), 'history'); }),
    org: () => { const o = S.org; row(bl('hq'), inl(o.hq), 'org'); row(bl('news'), inl(o.news), 'org'); row(bl('think'), inl(o.think), 'org'); row(bl('members'), has(o.members) ? inl(o.members) + (has(o.year) ? ` (${inl(o.year)})` : '') : '', 'org'); row(bl('religion'), inl(o.religion), 'org'); },
    wings: () => S.wings.forEach(x => (has(x.n) || E) && row(inl(x.t) || '&nbsp;', inl(x.n), 'wings')),
    ideology: () => {
      row(bl('ideology'), plain(S.ideo.filter(x => has(x.v)).map(x => inl(x.v))), 'ideology');
      const P = S.pos; let pos = inl(P.text);
      if (P.spec) pos += `<div class="ib-spec" role="img" aria-label="${esc(strip(P.text))}"><div class="ib-mark" style="left:${((+P.val + 3) / 6 * 100).toFixed(1)}%"></div></div>`;
      if (has(P.text) || P.spec || E) row(bl('position'), pos, 'ideology');
      if (P.axes) { row(bl('social'), inl(P.social), 'ideology'); row(bl('fiscal'), inl(P.fiscal), 'ideology'); }
    },
    affil: () => S.affil.forEach(x => (has(x.n) || E) && row(inl(x.t) || '&nbsp;', inl(x.n), 'affil')),
    colors: () => {
      const fmt = a => a.map(x => `<span class="ib-cb" style="background-color:${normHex(x.hex) || '#ffffff'}"></span>${inl(x.name)}`).join('<br>');
      const o = S.colors.filter(x => x.kind !== 'd' && normHex(x.hex)), d = S.colors.filter(x => x.kind === 'd' && normHex(x.hex));
      row(bl('colors'), fmt(o), 'colors'); if (d.length) row(bl('colorsDf'), fmt(d), 'colors');
    },
    motto: () => { row(bl('slogan'), inl(S.slogan), 'motto'); row(bl('anthem'), inl(S.anthem), 'motto'); },
    seats: () => {
      const list = S.seats.filter(x => has(x.t) || +x.n > 0);
      if (!list.length && !E) return;
      if (sec('seats').head) header(inl(S.seatsHead) || bl('seatsHead'), 'seats');
      list.forEach(x => {
        const s = Math.max(0, +x.s || 0), n = Math.max(0, +x.n || 0), pct = n ? Math.min(100, s / n * 100) : 0, c = normHex(x.c) || headColor();
        full(`${has(x.t) ? `<div class="ib-ch">${inl(x.t)}</div>` : ''}<div class="ib-bar" role="img" aria-label="${s} / ${n}"><div class="ib-fill" style="width:${pct.toFixed(2)}%;background-color:${c}"></div><div class="ib-num">${s.toLocaleString(S.boxLang)}&nbsp;/&nbsp;${n.toLocaleString(S.boxLang)}</div></div>`, 'seats');
      });
    },
    symbols: () => [['symbol', S.symbol], ['flag', S.flag]].forEach(([k, o]) => { const h = img(o, bl(k)); if (!h) return; if (sec('symbols').head) header(bl(k), 'symbols'); else rows.push(`<tr${go('symbols')}><th colspan="2" class="ib-full">${bl(k)}</th></tr>`); rows.push(`<tr${go('symbols')}><td colspan="2" class="ib-image">${h}</td></tr>`); }),
    custom: () => S.custom.forEach(x => { if (x.k === 'header') { if (has(x.t)) header(inl(x.t), 'custom'); } else if (x.k === 'full') { if (has(x.v)) full(inl(x.v), 'custom'); } else if (has(x.v) || E) row(inl(x.t) || '&nbsp;', inl(x.v), 'custom'); }),
    elections: () => {
      const el = S.el; if (!el.on || !el.rows.length) return;
      if (sec('elections').head) header(inl(el.title) || bl('elections'), 'elections');
      full(`<table class="ib-el"><tr>${el.cols.map(c => `<th>${inl(c)}</th>`).join('')}</tr>${el.rows.map(r => `<tr>${r.map(c => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table>`, 'elections');
    },
    web: () => { if (!has(S.website) && !E) return; const w = inl(S.website.replace(/^https?:\/\//i, '').replace(/\/$/, '')); if (sec('web').head) { header(bl('website'), 'web'); full(`<span class="lnk">${w}</span>`, 'web'); } else row(bl('website'), `<span class="lnk">${w}</span>`, 'web'); },
    country: () => row(bl('country'), inl(S.country), 'country')
  };
  const NOHEAD = ['seats', 'symbols', 'elections', 'web'];
  for (const s of S.order) {
    if (!s.on || !R[s.id]) continue;
    if (s.head && !NOHEAD.includes(s.id)) {
      const before = rows.length; R[s.id]();
      if (rows.length > before) rows.splice(before, 0, `<tr${go(s.id)}><th colspan="2" class="ib-header">${bl('s_' + s.id)}</th></tr>`);
    } else R[s.id]();
  }
  /* estilo do cabeçalho: neutro usa o cinza padrão das infoboxes */
  /* sem cor de partido = colorcode vazio na Wikipedia → "transparent" (sem preenchimento, texto #202122) */
  const noColor = !hasPartyColor();
  const pc = noColor ? 'transparent' : headColor(), pct = noColor ? '#202122' : headText();
  const vars = `--pc:${pc};--pct:${pct};--w:${S.look.w}em;--fs:${S.look.fs === 's' ? '12.32px' : '14.08px'};--ff:${FONTS[S.look.ff] || FONTS.wiki};` + (hs === 'plain' ? '--ph:#eaecf0;--pht:#202122;' : '');
  return `<table class="infobox pbx vcard" style='${vars}'><tbody>${rows.join('')}</tbody></table>`;
}
const sec = id => S.order.find(x => x.id === id) || { on: true, head: false };

/* ---------- 6. folha do artigo ---------- */
let pvRaf = 0;
function renderPreview() { cancelAnimationFrame(pvRaf); pvRaf = requestAnimationFrame(renderPreviewNow); }
function renderPreviewNow() {
  const sh = $('#sheet'), ph = n => Array.from({ length: n }, (_, i) => `<div class="ph" style="width:${[100, 97, 99, 92, 96, 64][i % 6]}%"></div>`).join('');
  sh.className = 'sheet' + (ui.view === 'box' ? ' boxonly' : '') + (ui.zoom ? ' zoom' : '');
  sh.innerHTML = `<h1>${inl(strip(S.name)) || '&nbsp;'}</h1><div class="boxwrap">${boxHTML(true)}</div><p>${t('lead')(S)}</p>${ph(5)}<h2>${t('secHist')}</h2>${ph(9)}<h2>${t('secIdeo')}</h2>${ph(7)}<h2>${t('secEl')}</h2>${ph(6)}`;
  document.title = (strip(S.name) ? strip(S.name) + ' — ' : '') + 'Party Maker';
}

/* ---------- 7. editor ---------- */
const getK = path => path.split('.').reduce((o, k) => o?.[k], S);
function setK(path, v) { const p = path.split('.'); let o = S; for (let i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = v; }

function fld(label, k, o = {}) {
  const v = getK(k) ?? '', id = 'f_' + k.replace(/\W/g, '_');
  let input;
  if (o.type === 'textarea') input = `<textarea id="${id}" data-k="${k}" rows="${o.rows || 2}" placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`;
  else if (o.type === 'select') input = `<select id="${id}" data-k="${k}"${o.re ? ' data-re="1"' : ''}>${o.opts.map(([a, b]) => `<option value="${esc(a)}"${String(v) === String(a) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  else if (o.type === 'check') return `<label class="chk"><input type="checkbox" id="${id}" data-k="${k}"${v ? ' checked' : ''}${o.re ? ' data-re="1"' : ''}> <span>${label}</span></label>`;
  else if (o.type === 'range') input = `<div class="row"><input type="range" id="${id}" data-k="${k}" data-t="num" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${v}" style="flex:1"><output class="mini" style="width:52px">${v}${o.unit || ''}</output></div>`;
  else input = `<input type="text" id="${id}" data-k="${k}" value="${esc(o.val ?? v)}" placeholder="${esc(o.ph || '')}"${o.dl ? ` list="${o.dl}"` : ''} autocomplete="off">`;
  return `<div class="f"><label for="${id}"><span class="mini"><b>${label}</b></span></label>${input}</div>`;
}

/* especificação das listas dinâmicas */
const LIST = {
  colors: { cls: 'col', add: () => ({ id: uid(), hex: '#3366cc', name: '', kind: S.colors.some(x => x.kind === 'o') ? 'd' : 'o' }), fields: [{ f: 'hex', type: 'color' }, { f: 'name', ph: () => t('colorName') }, { f: 'kind', type: 'select', opts: () => [['o', t('official')], ['d', t('defacto')]] }] },
  leaders: { add: () => ({ id: uid(), t: '', n: '' }), fields: [{ f: 't', ph: () => t('leaderTitle'), dl: 'dlLeader' }, { f: 'n', ph: () => t('leaderName') }] },
  hist: { add: () => ({ id: uid(), k: 'pred', v: '' }), fields: [{ f: 'k', type: 'select', opts: () => [['split', t('kSplit')], ['merger', t('kMerger')], ['pred', t('kPred')], ['succ', t('kSucc')]] }, { f: 'v', ph: () => t('histV') }] },
  ideo: { add: () => ({ id: uid(), v: '' }), fields: [{ f: 'v', ph: () => t('ideoPh') }] },
  affil: { add: () => ({ id: uid(), t: '', n: '' }), fields: [{ f: 't', ph: () => t('affT'), dl: 'dlAffil' }, { f: 'n', ph: () => t('affN') }] },
  wings: { add: () => ({ id: uid(), t: '', n: '' }), fields: [{ f: 't', ph: () => t('wingT'), dl: 'dlWing' }, { f: 'n', ph: () => t('wingN') }] },
  seats: { cls: 'c3', add: () => ({ id: uid(), t: '', s: 0, n: 100, c: '' }), fields: [{ f: 't', ph: () => t('chamber'), dl: 'dlCham' }, { f: 's', type: 'num', ph: () => t('seats') }, { f: 'n', type: 'num', ph: () => t('total') }, { f: 'c', type: 'swatch', ph: () => t('seatsColor') }] },
  custom: { add: () => ({ id: uid(), k: 'row', t: '', v: '' }), fields: [{ f: 'k', type: 'select', opts: () => [['row', t('kRow')], ['header', t('kHeader')], ['full', t('kFull')]] }, { f: 't', ph: () => t('customT') }, { f: 'v', ph: () => t('customV') }] },
  order: { noDel: true, fields: [{ f: 'on', type: 'check', label: x => bl('s_' + x.id) }, { f: 'head', type: 'check', label: () => t('secHead') }] }
};
function cellIn(fd, x, key) {
  const ph = fd.ph ? fd.ph() : '', v = x[fd.f] ?? '';
  switch (fd.type) {
    case 'color': { const h = normHex(v) || '#ffffff'; return `<input type="color" data-f="hex" value="${h}" aria-label="${esc(t('colorName'))} (picker)"><input type="text" data-f="hex" class="hex" value="${esc(v)}" maxlength="7" aria-label="Hex" spellcheck="false">`; }
    case 'select': return `<select data-f="${fd.f}" aria-label="${esc(fd.f)}">${fd.opts().map(([a, b]) => `<option value="${a}"${v === a ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    case 'num': return `<input type="number" data-f="${fd.f}" data-t="num" min="0" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" title="${esc(ph)}">`;
    case 'check': return `<label class="chk"><input type="checkbox" data-f="${fd.f}"${v ? ' checked' : ''}> <span>${esc(fd.label(x))}</span></label>`;
    case 'swatch': return `<input type="color" data-f="c" value="${normHex(v) || headColor()}" aria-label="${esc(ph)}" title="${esc(ph)}">`;
    default: return `<input type="text" data-f="${fd.f}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"${fd.dl ? ` list="${fd.dl}"` : ''} autocomplete="off">`;
  }
}
function listHTML(key, addLabel) {
  const spec = LIST[key], arr = S[key];
  const rows = arr.map((x, i) => `<li class="er${key === 'order' && !x.on ? ' off' : ''}" data-l="${key}" data-id="${x.id}">
    <div class="mv"><span class="hdl" title="${esc(t('drag'))}" aria-hidden="true">⠿</span><button class="ic" data-a="up"${i ? '' : ' disabled'} aria-label="${esc(t('up'))}">▲</button><button class="ic" data-a="down"${i < arr.length - 1 ? '' : ' disabled'} aria-label="${esc(t('down'))}">▼</button></div>
    <div class="fs ${spec.cls || ''}" style="--n:${spec.fields.length}">${spec.fields.map(fd => cellIn(fd, x, key)).join('')}</div>
    ${spec.noDel ? '<span></span>' : `<button class="ic del" data-a="del" aria-label="${esc(t('del'))}" title="${esc(t('del'))}">×</button>`}</li>`).join('');
  return `<ul class="el" data-list="${key}">${rows}</ul>${addLabel ? `<button class="btn sm add" data-a="add" data-v="${key}">${addLabel}</button>` : ''}`;
}
function imgEd(k, label) {
  const o = S[k], src = safeSrc(o.src), isData = /^data:/.test(src);
  return `<div class="sub">${label}</div><div class="imgrow">${src ? `<img class="thumb" src="${src}" alt="">` : `<div class="thumb none">${t('noImg')}</div>`}
   <div class="cb" style="padding:0;gap:8px">
     <input type="url" data-k="${k}.src" value="${isData ? '' : esc(o.src)}" placeholder="${esc(isData ? t('imgUploaded') : t('imgUrl'))}" aria-label="${esc(label)} URL">
     <div class="row"><button class="btn sm" data-a="upload" data-v="${k}">${t('upload')}</button>${src ? `<button class="btn sm danger" data-a="imgdel" data-v="${k}">${t('remove')}</button>` : ''}
       <label class="chk mini"><input type="checkbox" data-k="${k}.full"${o.full ? ' checked' : ''}> ${t('fullW')}</label></div>
     ${o.full ? '' : `<div class="row"><span class="mini">${t('size')}</span><input type="range" data-k="${k}.w" data-t="num" min="40" max="400" step="5" value="${o.w}" style="flex:1" aria-label="${esc(t('size'))}"><output class="mini">${o.w}px</output></div>`}
     <input type="text" data-k="${k}.cap" value="${esc(o.cap)}" placeholder="${esc(t('caption'))}" aria-label="${esc(t('caption'))}">
   </div></div>`;
}
function elEd() {
  const el = S.el;
  return `${fld(t('elOn'), 'el.on', { type: 'check', re: 1 })}${fld(t('elTitle'), 'el.title', { ph: bl('elections') })}
  <div class="etab"><table><thead><tr>${el.cols.map((c, ci) => `<th><div class="row" style="flex-wrap:nowrap;gap:2px"><input type="text" data-ec="${ci}" value="${esc(c)}" aria-label="Col ${ci + 1}"><button class="ic del" data-a="delcol" data-v="${ci}" title="${esc(t('delCol'))}" aria-label="${esc(t('delCol'))}">×</button></div></th>`).join('')}<th></th></tr></thead>
  <tbody>${el.rows.map((r, ri) => `<tr>${r.map((c, ci) => `<td><input type="text" data-er="${ri}" data-ec="${ci}" value="${esc(c)}" aria-label="${esc(el.cols[ci] || '')} ${ri + 1}"></td>`).join('')}<td><button class="ic del" data-a="delrow" data-v="${ri}" aria-label="${esc(t('del'))}">×</button></td></tr>`).join('')}</tbody></table></div>
  <div class="row"><button class="btn sm add" data-a="addrow">${t('addRow')}</button><button class="btn sm add" data-a="addcol">${t('addCol')}</button></div>`;
}
function card(key, title, body, small = '') {
  return `<details class="card" id="c_${key}" data-card="${key}"${ui.open[key] ? ' open' : ''}><summary>${title}${small ? `<small>${small}</small>` : ''}</summary><div class="cb">${body}</div></details>`;
}
function datalists() {
  const b = B(), dl = (id, a) => `<datalist id="${id}">${a.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  return dl('dlLeader', b.leaderSug) + dl('dlAffil', b.affSug) + dl('dlWing', b.wingSug) + dl('dlCham', b.chamSug) + dl('dlPos', [...b.pos, ...b.posExtra]);
}
function renderEditor() {
  const ed = $('#ed'), sc = ed.scrollTop, P = S.pos, b = B();
  const specLbls = b.pos;
  ed.innerHTML = datalists() + `<p class="note">${esc(t('markup'))}</p>` + [
    card('basic', t('cBasic'), `${fld(t('fName'), 'name')}${fld(t('fNative'), 'native')}<div class="grid2">${fld(t('fAbbr'), 'abbr')}${fld(t('fCountry'), 'country')}</div><div class="grid2">${fld(t('fFounded'), 'founded')}${fld(t('fDissolved'), 'dissolved')}</div>${fld(t('fSlogan'), 'slogan')}${fld(t('fAnthem'), 'anthem')}${fld(t('fWebsite'), 'website', { ph: 'example.org' })}`),
    card('images', t('cImages'), imgEd('logo', t('fLogo')) + imgEd('flag', t('fFlag')) + imgEd('symbol', t('fSymbol'))),
    card('colors', t('cColors'), `<p class="mini" style="margin:0">${esc(t('colorNote'))}</p>${listHTML('colors', t('addColor'))}`, S.colors.length || ''),
    card('leaders', t('cLeaders'), listHTML('leaders', t('addLeader')), S.leaders.length || ''),
    card('hist', t('cHist'), listHTML('hist', t('addHist')), S.hist.length || ''),
    card('ideo', t('cIdeo'), `${listHTML('ideo', t('addIdeo'))}${fld(t('fPosition'), 'pos.text', { ph: t('posPh'), dl: 'dlPos' })}
      ${fld(t('spec'), 'pos.spec', { type: 'check', re: 1 })}
      ${P.spec ? `<div class="spec-ed"><input type="range" data-k="pos.val" data-t="num" min="-3" max="3" step="0.5" value="${P.val}" aria-label="${esc(t('spec'))}" aria-valuetext="${esc(specLbls[Math.round(+P.val) + 3])}"><div class="lbls">${specLbls.filter((_, i) => i % 2 === 0 || i === 3).map(x => `<span>${esc(x)}</span>`).join('')}</div><div class="row"><span class="mini" id="specLbl">${esc(specLbls[Math.round(+P.val) + 3])}</span><button class="btn sm" data-a="specuse">${t('specUse')}</button></div></div>` : ''}
      ${fld(t('axes'), 'pos.axes', { type: 'check', re: 1 })}
      ${P.axes ? `<div class="grid2">${fld(t('fSocial'), 'pos.social')}${fld(t('fFiscal'), 'pos.fiscal')}</div>` : ''}`, S.ideo.length || ''),
    card('affil', t('cAffil'), listHTML('affil', t('addAffil')), S.affil.length || ''),
    card('wings', t('cWings'), listHTML('wings', t('addWing')), S.wings.length || ''),
    card('org', t('cOrg'), `${fld(t('fHq'), 'org.hq', { type: 'textarea', rows: 2 })}<div class="grid2">${fld(t('fNews'), 'org.news')}${fld(t('fThink'), 'org.think')}</div><div class="grid3">${fld(t('fMembers'), 'org.members')}${fld(t('fYear'), 'org.year')}<span></span></div>${fld(t('fReligion'), 'org.religion')}`),
    card('seats', t('cSeats'), `${fld(t('seatsHead'), 'seatsHead', { ph: bl('seatsHead') })}${listHTML('seats', t('addChamber'))}`, S.seats.length || ''),
    card('custom', t('cCustom'), listHTML('custom', t('addCustom')), S.custom.length || ''),
    card('el', t('cEl'), elEd(), S.el.on ? S.el.rows.length : ''),
    card('look', t('cLook'), `<div class="grid2">${fld(t('boxLang'), 'boxLang', { type: 'select', re: 1, opts: LANG_OPTS })}${fld(t('fontFam'), 'look.ff', { type: 'select', opts: [['wiki', t('ffWiki')], ['sys', t('ffSys')], ['serif', t('ffSerif')]] })}</div>
      ${fld(t('width'), 'look.w', { type: 'range', min: 16, max: 36, step: .5, unit: 'em' })}
      ${fld(t('fontSize'), 'look.fs', { type: 'select', opts: [['n', t('fsN')], ['s', t('fsS')]] })}
      <div class="f"><span class="mini"><b>${t('headStyle')}</b></span><div class="seg" role="group">${[['fill', t('hsFill')], ['bar', t('hsBar')], ['plain', t('hsPlain')]].map(([v, l]) => `<button data-a="hs" data-v="${v}" class="${S.look.hs === v ? 'on' : ''}" aria-pressed="${S.look.hs === v}">${l}</button>`).join('')}</div></div>
      <div class="f"><span class="mini"><b>${t('headColor')}</b></span><div class="row"><input type="color" data-k="look.hc" value="${headColor()}" aria-label="${esc(t('headColor'))}"><label class="chk mini"><input type="checkbox" data-a2="hcauto"${normHex(S.look.hc) ? '' : ' checked'}> ${t('headAuto')}</label></div></div>
      <div class="f"><span class="mini"><b>${t('textColor')}</b></span><div class="seg" role="group">${[['auto', t('tcAuto')], ['#ffffff', t('tcWhite')], ['#202122', t('tcBlack')]].map(([v, l]) => `<button data-a="tc" data-v="${v}" class="${S.look.tc === v ? 'on' : ''}" aria-pressed="${S.look.tc === v}">${l}</button>`).join('')}</div></div>
      ${fld(t('showEmpty'), 'look.empty', { type: 'check' })}`),
    card('order', t('cOrder'), `<p class="mini" style="margin:0">${esc(t('orderNote'))}</p>${listHTML('order')}`)
  ].join('') + `<footer class="credit"><a href="https://github.com/RegulusAnon/wikiboxpartyeditor" target="_blank" rel="noopener">GitHub</a> · ${esc(t('credit'))}</footer>`;
  ed.scrollTop = sc;
}
function renderAll() { renderEditor(); renderPreviewNow(); updUndo(); }

/* ---------- 8. eventos, undo/redo, autosave ---------- */
let hist = [], hpos = -1, ctimer = 0;
const STORE = 'partybox-forge:v2';
function commit() {
  clearTimeout(ctimer); ctimer = 0;
  const j = JSON.stringify(S); if (j === hist[hpos]) return;
  hist = hist.slice(0, hpos + 1); hist.push(j); if (hist.length > 120) hist.shift(); hpos = hist.length - 1;
  updUndo(); persist(j);
}
const commitSoon = () => { clearTimeout(ctimer); ctimer = setTimeout(commit, 450); };
function undo() { if (ctimer) commit(); if (hpos > 0) { hpos--; S = JSON.parse(hist[hpos]); renderAll(); persist(hist[hpos]); } }
function redo() { if (hpos < hist.length - 1) { hpos++; S = JSON.parse(hist[hpos]); renderAll(); persist(hist[hpos]); } }
function updUndo() { $('#bUndo').disabled = hpos <= 0 && !ctimer; $('#bRedo').disabled = hpos >= hist.length - 1; }
let warnedStore = false;
function persist(j) { try { localStorage.setItem(STORE, j); } catch (e) { if (!warnedStore) { warnedStore = true; toast(t('autosaveOff')); } } }

function val(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.dataset.t === 'num') { const v = parseFloat(el.value); return isNaN(v) ? 0 : v; }
  return el.value;
}
function itemOf(el) { const li = el.closest('.er'); if (!li) return null; const arr = S[li.dataset.l], i = arr.findIndex(x => x.id === li.dataset.id); return i < 0 ? null : { arr, i, x: arr[i], li, key: li.dataset.l }; }

function onEdit(e) {
  const el = e.target;
  if (el.dataset.k) {
    let v = val(el);
    if (el.dataset.k === 'look.hc') { v = normHex(v) || ''; const cb = $('[data-a2="hcauto"]'); if (cb) cb.checked = false; }
    setK(el.dataset.k, v);
    const out = el.parentElement.querySelector('output'); if (out) out.textContent = v + (el.dataset.k === 'look.w' ? 'em' : el.type === 'range' && el.dataset.k !== 'pos.val' ? 'px' : '');
    if (el.dataset.k === 'pos.val') { const l = B().pos[Math.round(v) + 3]; const s = $('#specLbl'); if (s) s.textContent = l; el.setAttribute('aria-valuetext', l); }
  } else if (el.dataset.f) {
    const it = itemOf(el); if (!it) return;
    if (el.dataset.f === 'hex') {
      const h = normHex(el.value); if (el.type === 'color' || h) it.x.hex = h || el.value;
      it.li.querySelectorAll('[data-f="hex"]').forEach(o => { if (o !== el) o.value = o.type === 'color' ? (h || '#ffffff') : (h || el.value); });
      if (!h && el.type !== 'color') return;
    } else it.x[el.dataset.f] = val(el);
    if (it.key === 'order' && el.dataset.f === 'on') it.li.classList.toggle('off', !el.checked);
  } else if (el.dataset.ec != null) {
    const ci = +el.dataset.ec;
    if (el.dataset.er != null) S.el.rows[+el.dataset.er][ci] = el.value; else S.el.cols[ci] = el.value;
  } else if (el.dataset.a2 === 'hcauto') {
    S.look.hc = el.checked ? '' : headColor(); renderEditor();
  } else return;
  renderPreview(); commitSoon(); updUndo();
  if (e.type === 'change' && el.dataset.re) { if (el.dataset.k === 'boxLang') relabelElections(); commit(); renderEditor(); }
}
/* ao trocar o idioma da caixa, renomeia as colunas da tabela eleitoral se ainda forem as padrão */
function relabelElections() { const all = LANGS.map(l => I18N[l].box.elCols.join('|')); if (all.includes(S.el.cols.join('|'))) S.el.cols = [...B().elCols]; }

function act(a, btn) {
  const v = btn.dataset.v;
  if (ctimer && !['undo', 'redo', 'mclose', 'view', 'theme'].includes(a)) commit(); /* fecha a digitação pendente como um passo próprio */
  switch (a) {
    case 'undo': undo(); return;
    case 'redo': redo(); return;
    case 'new': S = blank(); commit(); renderAll(); toast(t('cleared')); return;
    case 'png': exportPNG(); return;
    case 'html': exportHTML(); return;
    case 'wiki': exportWiki(); return;
    case 'save': saveJSON(); return;
    case 'open': $('#fileJson').value = ''; $('#fileJson').click(); return;
    case 'share': shareLink(); return;
    case 'theme': { const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); const nx = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = nx; try { localStorage.setItem('pbf:theme', nx); } catch (e) {} return; }
    case 'view': ui.view = v; $$('#viewSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); renderPreviewNow(); return;
    case 'mclose': closeModal(); return;
    case 'hs': S.look.hs = v; break;
    case 'tc': S.look.tc = v; break;
    case 'specuse': S.pos.text = B().pos[Math.round(+S.pos.val) + 3]; break;
    case 'upload': ui.imgTarget = v; $('#fileImg').value = ''; $('#fileImg').click(); return;
    case 'imgdel': S[v].src = ''; break;
    case 'add': { S[v].push(LIST[v].add()); ui.open[cardOfList(v)] = true; commit(); renderAll(); const rows = $$(`[data-list="${v}"] .er`); const last = rows[rows.length - 1]; const f = last && last.querySelector('input[type=text],select'); f && f.focus(); return; }
    case 'up': case 'down': case 'del': {
      const it = itemOf(btn); if (!it) return;
      if (a === 'del') it.arr.splice(it.i, 1);
      else { const j = it.i + (a === 'up' ? -1 : 1); if (j < 0 || j >= it.arr.length) return; [it.arr[it.i], it.arr[j]] = [it.arr[j], it.arr[it.i]]; }
      commit(); renderAll();
      if (a !== 'del') { const nb = $(`.er[data-id="${it.x.id}"] [data-a="${a}"]`); (nb && !nb.disabled ? nb : $(`.er[data-id="${it.x.id}"] .ic`))?.focus(); }
      return;
    }
    case 'addrow': S.el.rows.push(S.el.cols.map(() => '')); S.el.on = true; break;
    case 'addcol': S.el.cols.push(''); S.el.rows.forEach(r => r.push('')); break;
    case 'delrow': S.el.rows.splice(+v, 1); break;
    case 'delcol': if (S.el.cols.length > 1) { S.el.cols.splice(+v, 1); S.el.rows.forEach(r => r.splice(+v, 1)); } break;
    case 'pngscale': pngScale = +v; $$('#pngSeg button').forEach(b => b.classList.toggle('on', +b.dataset.v === pngScale)); paintPNG(); return;
    case 'pngmargin': pngMargin = +v; $$('#pngMar button').forEach(b => b.classList.toggle('on', +b.dataset.v === pngMargin)); paintPNG(); return;
    case 'dlpng': if (lastBlob) download(fname() + '.png', lastBlob); return;
    case 'copyimg': copyImage(); return;
    case 'copyta': copyText($('#mbox textarea').value); return;
    case 'dlta': download(btn.dataset.name, new Blob([$('#mbox textarea').value], { type: btn.dataset.type || 'text/plain' })); return;
    default: return;
  }
  commit(); renderAll();
}
const cardOfList = k => ({ colors: 'colors', leaders: 'leaders', hist: 'hist', ideo: 'ideo', affil: 'affil', wings: 'wings', seats: 'seats', custom: 'custom', order: 'order' })[k];

/* abre o cartão correspondente à linha clicada na prévia */
function goTo(key) {
  const c = SEC_CARD[key] || key, el = $('#c_' + c); if (!el) return;
  if (ui.m === 'pv') setM('ed');
  ui.open[c] = true; el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  const f = el.querySelector('.cb input[type=text],.cb input[type=url],.cb textarea,.cb select'); f && f.focus({ preventScroll: true });
}
function setM(m) { ui.m = m; $('#work').dataset.m = m; $$('.mtabs button').forEach(b => b.classList.toggle('on', b.dataset.v === m)); }

/* arrastar e soltar nas listas (alça ⠿); setas cobrem teclado e toque */
let drag = null;
function initDnD(root) {
  root.addEventListener('pointerdown', e => { const h = e.target.closest('.hdl'); if (h) h.closest('.er').draggable = true; });
  root.addEventListener('dragstart', e => { const li = e.target.closest?.('.er'); if (!li || !li.draggable) return; drag = { key: li.dataset.l, id: li.dataset.id }; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', li.dataset.id); } catch (_) {} });
  root.addEventListener('dragover', e => { const li = e.target.closest('.er'); if (!drag || !li || li.dataset.l !== drag.key) return; e.preventDefault(); const r = li.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2; $$('.er.over,.er.overb', root).forEach(x => x.classList.remove('over', 'overb')); li.classList.add(after ? 'overb' : 'over'); });
  root.addEventListener('drop', e => {
    const li = e.target.closest('.er'); if (!drag || !li || li.dataset.l !== drag.key) return; e.preventDefault();
    const arr = S[drag.key], from = arr.findIndex(x => x.id === drag.id); let to = arr.findIndex(x => x.id === li.dataset.id);
    const r = li.getBoundingClientRect(); if (e.clientY > r.top + r.height / 2) to++;
    if (from < 0 || to < 0) return; const [x] = arr.splice(from, 1); if (from < to) to--; arr.splice(to, 0, x);
    drag = null; commit(); renderAll();
  });
  root.addEventListener('dragend', () => { drag = null; $$('.er', root).forEach(x => { x.classList.remove('drag', 'over', 'overb'); x.draggable = false; }); });
}

/* imagens enviadas: redimensiona para no máximo 800px e embute como Data URL */
function loadImg(file) {
  return new Promise((res, rej) => {
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => {
      if (file.type === 'image/svg+xml') return res(r.result);
      const im = new Image(); im.onerror = rej;
      im.onload = () => { const s = Math.min(1, 800 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', .9) : c.toDataURL('image/png')); };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

/* ---------- utilidades de modal / toast / arquivos ---------- */
let tt = 0;
function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2800); }
let lastFocus = null;
function openModal(h) { lastFocus = document.activeElement; $('#mbox').innerHTML = h; $('#modal').classList.add('open'); const f = $('#mbox textarea, #mbox .btn.pri, #mbox button'); f && f.focus(); }
function closeModal() { $('#modal').classList.remove('open'); $('#mbox').innerHTML = ''; pngJob++; lastFocus && lastFocus.focus && lastFocus.focus(); }
const fname = () => strip(S.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'infobox';
function download(name, blob) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(t('downloaded')); }
function copyText(s) {
  const fb = () => { const ta = $('#mbox textarea'); if (ta) { ta.focus(); ta.select(); try { if (document.execCommand('copy')) return toast(t('copied')); } catch (e) {} } toast(t('copyFail')); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(() => toast(t('copied')), fb); else fb();
}
const textModal = (title, note, text, file, type) => openModal(`<h2 id="mtitle">${title}</h2><p class="mini" style="margin:0">${esc(note)}</p><textarea readonly spellcheck="false">${esc(text)}</textarea>
  <div class="mfoot"><button class="btn" data-a="mclose">${t('close')}</button>${file ? `<button class="btn" data-a="dlta" data-name="${esc(file)}" data-type="${type}">${file.endsWith('.html') ? t('downloadHtml') : t('downloadTxt')}</button>` : ''}<button class="btn pri" data-a="copyta">${t('copy')}</button></div>`);

/* ---------- 9. exportações ---------- */
/* PNG: html2canvas (local, em vendor/) com reserva via SVG foreignObject */
let pngScale = 2, pngMargin = 0, pngJob = 0, lastBlob = null;
async function foRender(el, scale) {
  const r = el.getBoundingClientRect(), W = Math.ceil(r.width), H = Math.ceil(r.height);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${BOX_CSS}</style>${new XMLSerializer().serializeToString(el)}</div></foreignObject></svg>`;
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode();
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.scale(scale, scale); x.drawImage(im, 0, 0); return c;
}
/* verifica se uma imagem externa permite leitura via CORS (senão não entra no PNG) */
const corsOK = src => new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(true); i.onerror = () => r(false); i.src = src; });
async function renderCanvas(scale, margin) {
  const cap = $('#cap');
  cap.innerHTML = `<div style="display:inline-block;padding:${margin}px;background:#fff">${boxHTML(false)}</div>`;
  const el = cap.firstChild, imgs = $$('img', el);
  try {
    await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    /* html2canvas deforma SVGs: rasteriza cada SVG no tamanho exibido × escala */
    await Promise.all(imgs.filter(i => /^data:image\/svg/i.test(i.getAttribute('src')) && i.naturalWidth).map(async i => {
      const w = i.getBoundingClientRect().width, h = i.getBoundingClientRect().height; if (!w || !h) return;
      const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      i.style.width = w + 'px'; i.style.height = h + 'px'; i.src = c.toDataURL('image/png'); await i.decode().catch(() => {});
    }));
    const ext = imgs.filter(i => /^https?:/i.test(i.getAttribute('src')));
    const blocked = (await Promise.all(ext.map(i => corsOK(i.src)))).includes(false);
    try {
      if (window.html2canvas) { const c = await html2canvas(el, { scale, backgroundColor: '#ffffff', useCORS: true, logging: false }); c.toDataURL(); return { c, blocked }; }
    } catch (e) { console.warn('html2canvas falhou; usando renderizador alternativo', e); }
    try { const c = await foRender(el, scale); c.toDataURL(); return { c, blocked }; } catch (e) { return { c: null, blocked }; }
  } finally { cap.innerHTML = ''; }
}
async function paintPNG() {
  const job = ++pngJob, out = $('#pngOut'); if (!out) return; out.innerHTML = `<p class="mini">${t('generating')}</p>`; lastBlob = null;
  const { c, blocked } = await renderCanvas(pngScale, pngMargin * 1); if (job !== pngJob || !$('#pngOut')) return;
  if (!c) { out.innerHTML = `<p class="mini">${t('pngFail')}</p>`; return; }
  const url = c.toDataURL('image/png'); lastBlob = await new Promise(r => c.toBlob(r, 'image/png'));
  if (job !== pngJob || !$('#pngOut')) return;
  out.innerHTML = `<img src="${url}" alt="PNG" style="width:${Math.round(c.width / pngScale)}px">`;
  $('#pngInfo').textContent = `${c.width} × ${c.height} px`;
  $('#pngWarn').textContent = blocked ? t('pngCors') : '';
}
function exportPNG() {
  openModal(`<h2 id="mtitle">${t('pngTitle')}</h2><p class="mini" style="margin:0">${t('pngNote')}</p>
   <div class="pngrow"><span class="mini">${t('resolution')}</span><div class="seg" id="pngSeg">${[2, 3, 4].map(n => `<button data-a="pngscale" data-v="${n}" class="${pngScale === n ? 'on' : ''}">${n}×</button>`).join('')}</div>
   <span class="mini">${t('margin')}</span><div class="seg" id="pngMar">${[0, 12, 24].map(n => `<button data-a="pngmargin" data-v="${n}" class="${pngMargin === n ? 'on' : ''}">${n}px</button>`).join('')}</div><span class="mini" id="pngInfo"></span></div>
   <div id="pngOut"></div><p class="mini" id="pngWarn" style="margin:0;color:var(--bad)"></p><p class="mini" style="margin:0">${t('saveHint')}</p>
   <div class="mfoot"><button class="btn" data-a="mclose">${t('close')}</button><button class="btn" data-a="copyimg">${t('copyImg')}</button><button class="btn pri" data-a="dlpng">${t('download')} PNG</button></div>`);
  paintPNG();
}
async function copyImage() {
  try { if (!lastBlob || !window.ClipboardItem) throw 0; await navigator.clipboard.write([new ClipboardItem({ 'image/png': lastBlob })]); toast(t('imgCopied')); }
  catch (e) { toast(t('imgCopyFail')); }
}

/* HTML autônomo */
function exportHTML() {
  const html = `<!-- ${strip(S.name) || 'Infobox'} — gerado com Party Maker -->\n<style>${BOX_CSS.trim()}\n</style>\n${boxHTML(false).replace(/<tr>/g, '\n<tr>')}\n`;
  textModal(t('htmlTitle'), t('htmlNote'), html, fname() + '.html', 'text/html');
}

/* Wikitext para {{Infobox political party}} */
function wikitext() {
  const o = ['{{Infobox political party'], p = (k, v) => { if (has(v)) o.push(`| ${k.padEnd(17)} = ${String(v).replace(/\r?\n/g, '<br />')}`); };
  const pl = a => a.length > 1 ? `{{plainlist|\n${a.map(x => '* ' + x).join('\n')}\n}}` : (a[0] || '');
  const by = (arr, re) => arr.filter(x => has(x.n) && re.test(strip(x.t)));
  const hc = headColor(), notes = [];
  p('name', S.name); p('native_name', S.native);
  if (S.logo.src) { p('logo', 'Logo.svg <!-- envie a imagem ao Commons e troque o nome -->'); if (!S.logo.full) p('logo_size', S.logo.w + 'px'); p('caption', S.logo.cap); }
  if (hasPartyColor()) p('colorcode', hc); p('abbreviation', S.abbr);
  S.leaders.filter(x => has(x.n)).forEach((x, i) => { p(`leader${i + 1}_title`, x.t); p(`leader${i + 1}_name`, x.n); });
  p('slogan', S.slogan); p('founded', S.founded); p('dissolved', S.dissolved);
  const H = k => S.hist.filter(x => x.k === k && has(x.v)).map(x => x.v).join('<br />');
  p('split', H('split')); p('merger', H('merger')); p('predecessor', H('pred')); p('successor', H('succ'));
  p('headquarters', S.org.hq); p('newspaper', S.org.news); p('think_tank', S.org.think);
  const W = S.wings.filter(x => has(x.n)), used = new Set();
  [['youth_wing', /youth|juven|jove|jóve/i], ['student_wing', /student|estud/i], ['wing_women', /wom|femin|mujer|mulher/i], ['lgbt_wing', /lgbt/i]].forEach(([k, re]) => { const m = W.find(x => !used.has(x) && re.test(strip(x.t))); if (m) { used.add(m); p(k, m.n); } });
  W.filter(x => !used.has(x)).forEach((x, i) => { p(`wing${i + 1}_title`, x.t); p(`wing${i + 1}`, x.n); });
  p('membership', S.org.members); p('membership_year', S.org.year);
  p('ideology', pl(S.ideo.filter(x => has(x.v)).map(x => x.v)));
  p('position', S.pos.text + (S.pos.axes ? [['Social', S.pos.social], ['Fiscal', S.pos.fiscal]].filter(x => has(x[1])).map(x => `<br />${x[0]}: ${x[1]}`).join('') : ''));
  p('religion', S.org.religion);
  const A = S.affil.filter(x => has(x.n)), ua = new Set();
  [['europarl', /parlament|parliament/i], ['international', /internac|internat/i], ['european', /europ/i], ['national', /nacion|nation/i]].forEach(([k, re]) => { const m = A.filter(x => !ua.has(x) && re.test(strip(x.t))); if (m.length) { m.forEach(x => ua.add(x)); p(k, m.map(x => x.n).join('<br />')); } });
  A.filter(x => !ua.has(x)).forEach(x => notes.push(`${strip(x.t)}: ${x.n}`));
  const cb = a => a.map(x => `{{color box|${normHex(x.hex)}|border=darkgray}} ${x.name}`).join('<br />');
  const co = S.colors.filter(x => x.kind !== 'd' && normHex(x.hex)), cd = S.colors.filter(x => x.kind === 'd' && normHex(x.hex));
  p('colours', cb(co) + (cd.length ? (co.length ? '<br />' : '') + cb(cd).split('<br />').map(s => s + " ''(de facto)''").join('<br />') : ''));
  p('anthem', S.anthem);
  S.seats.filter(x => has(x.t) || +x.n > 0).forEach((x, i) => { p(`seats${i + 1}_title`, x.t); p(`seats${i + 1}`, `{{Composition bar|${+x.s || 0}|${+x.n || 0}|hex=${normHex(x.c) || hc}}}`); });
  if (S.symbol.src) p('election_symbol', '[[File:Symbol.svg|120px]] <!-- envie ao Commons -->');
  if (S.flag.src) p('flag', '[[File:Flag.svg|150px|border]] <!-- envie ao Commons -->');
  p('website', has(S.website) ? `{{URL|${S.website}}}` : ''); p('country', S.country);
  S.custom.forEach(x => { if (x.k === 'row' && has(x.v)) notes.push(`${strip(x.t)}: ${x.v}`); else if (x.k === 'full' && has(x.v)) notes.push(x.v); });
  o.push('}}');
  let out = o.join('\n');
  if (notes.length) out += `\n<!-- Campos sem parâmetro equivalente na predefinição:\n${notes.map(n => '  ' + n).join('\n')}\n-->`;
  if (S.el.on && S.el.rows.length) out += `\n\n== ${strip(S.el.title) || bl('elections')} ==\n{| class="wikitable" style="text-align:center"\n! ${S.el.cols.join(' !! ')}\n${S.el.rows.map(r => '|-\n| ' + r.join(' || ')).join('\n')}\n|}`;
  return out;
}
const exportWiki = () => textModal(t('wikiTitle'), t('wikiNote'), wikitext(), fname() + '-wikitext.txt', 'text/plain');

/* JSON */
function saveJSON() { download(fname() + '.partybox.json', new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })); }
async function openJSON(file) {
  try { const o = JSON.parse(await file.text()); if (!o || typeof o !== 'object' || (!('name' in o) && !o.state)) throw 0; S = normalize(o.state || o); commit(); renderAll(); toast(t('opened')); }
  catch (e) { toast(t('badJson')); }
}

/* Link compartilhável: estado comprimido (deflate) no fragmento #p= */
const b64u = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (window.CompressionStream) { const st = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw')); return 'z' + b64u(new Uint8Array(await new Response(st).arrayBuffer())); }
  return 'j' + b64u(bytes);
}
async function unpack(s) {
  const bytes = unb64u(s.slice(1));
  if (s[0] === 'z') { const st = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return JSON.parse(await new Response(st).text()); }
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function shareLink() {
  const o = clone(S); let omitted = 0;
  for (const k of ['logo', 'flag', 'symbol']) if (/^data:/.test(o[k].src) && o[k].src.length > 16000) { o[k].src = ''; omitted++; }
  /* logos dos exemplos são recriados a partir da chave, mantendo o link curto */
  for (const k of ['logo', 'flag', 'symbol']) for (const [n, u] of Object.entries(LOGOS)) if (o[k].src === u) o[k].src = 'preset:' + n;
  const url = location.href.split('#')[0] + '#p=' + await pack(o);
  openModal(`<h2 id="mtitle">${t('linkTitle')}</h2><p class="mini" style="margin:0">${esc(t('linkNote'))}${omitted ? '<br><b>' + esc(t('linkImgs')) + '</b>' : ''}</p><textarea readonly spellcheck="false" style="min-height:120px;white-space:pre-wrap;word-break:break-all">${esc(url)}</textarea><p class="mini" style="margin:0">${url.length.toLocaleString()} chars</p>
   <div class="mfoot"><button class="btn" data-a="mclose">${t('close')}</button><button class="btn pri" data-a="copyta">${t('copy')}</button></div>`);
}
const fromPresetRefs = o => { for (const k of ['logo', 'flag', 'symbol']) { const m = /^preset:(\w+)$/.exec(o?.[k]?.src || ''); if (m && LOGOS[m[1]]) o[k].src = LOGOS[m[1]]; } return o; };

/* ---------- 10. i18n e inicialização ---------- */
function applyI18n() {
  document.documentElement.lang = ui.lang === 'pt' ? 'pt-BR' : ui.lang;
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('#bUndo').title = $('#bUndo').ariaLabel = t('undo'); $('#bRedo').title = $('#bRedo').ariaLabel = t('redo');
  $('#bTheme').title = $('#bTheme').ariaLabel = t('theme'); $('#uiLang').title = t('uiLang');
  $('#preset').innerHTML = `<option value="">${esc(t('presetPick'))}</option>${Object.entries(PRESET_NAMES).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}<option value="blank">${esc(t('presetBlank'))}</option>`;
  $('#uiLang').value = ui.lang;
}

async function init() {
  const st = document.createElement('style'); st.id = 'boxcss'; st.textContent = BOX_CSS; document.head.appendChild(st);
  try { const th = localStorage.getItem('pbf:theme'); if (th) document.documentElement.dataset.theme = th; } catch (e) {}
  let saved = null; try { saved = localStorage.getItem('pbf:lang'); } catch (e) {}
  const nav = (navigator.language || 'pt').slice(0, 2);
  /* cada pasta de idioma (/, /en/, /es/, /fr/, /ru/) fixa o idioma da interface */
  const pageLang = document.documentElement.dataset.pmLang;
  ui.lang = LANGS.includes(pageLang) ? pageLang : LANGS.includes(saved) ? saved : LANGS.includes(nav) ? nav : 'pt';

  /* ordem de carregamento: link (#p=) → autosave → exemplo inicial */
  let loaded = false;
  const m = /#p=([\w-]+)/.exec(location.hash);
  if (m) { try { S = normalize(fromPresetRefs(await unpack(m[1]))); loaded = 'link'; history.replaceState(null, '', location.pathname + location.search); } catch (e) { console.warn('link inválido', e); } }
  if (!loaded) { try { const j = localStorage.getItem(STORE); if (j) { S = normalize(JSON.parse(j)); loaded = 'store'; } } catch (e) {} }
  if (!loaded) S = normalize(PRESETS.aurora());

  applyI18n(); commit(); renderAll();
  if (loaded === 'link') toast(t('fromLink'));

  const ed = $('#ed');
  ed.addEventListener('input', onEdit);
  ed.addEventListener('change', onEdit);
  ed.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.card) ui.open[d.dataset.card] = d.open; }, true);
  initDnD(ed);
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { e.preventDefault(); act(b.dataset.a, b); } });
  $('#sheet').addEventListener('click', e => { const r = e.target.closest('[data-go]'); if (r) goTo(r.dataset.go); });
  $$('.mtabs button').forEach(b => b.addEventListener('click', () => setM(b.dataset.v)));
  $('#zoomFit').addEventListener('change', e => { ui.zoom = e.target.checked; renderPreviewNow(); });
  $('#preset').addEventListener('change', e => { const v = e.target.value; e.target.value = ''; if (!v) return; S = normalize(v === 'blank' ? blank() : PRESETS[v]()); commit(); renderAll(); toast(t('presetLoaded')); });
  $('#uiLang').addEventListener('change', e => {
    ui.lang = e.target.value; try { localStorage.setItem('pbf:lang', ui.lang); } catch (_) {}
    /* vai para a página do idioma escolhido; o projeto segue pelo salvamento automático */
    const root = document.documentElement.dataset.pmRoot;
    if (root !== undefined) { commit(); location.href = root + (ui.lang === 'pt' ? '' : ui.lang + '/') + 'index.html'; return; }
    applyI18n(); renderAll();
  });
  $('#fileJson').addEventListener('change', e => { const f = e.target.files[0]; if (f) openJSON(f); });
  $('#fileImg').addEventListener('change', async e => {
    const f = e.target.files[0], k = ui.imgTarget; if (!f || !k) return;
    try { S[k].src = await loadImg(f); commit(); renderAll(); } catch (err) { toast(t('imgErr')); }
  });
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#modal').classList.contains('open')) { closeModal(); return; }
    const inText = e.target.matches('input[type=text],input[type=url],input[type=number],textarea');
    if (!(e.ctrlKey || e.metaKey) || inText) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });
  /* armadilha de foco simples no modal */
  $('#modal').addEventListener('keydown', e => {
    if (e.key !== 'Tab') return; const f = $$('#mbox button,#mbox textarea,#mbox a'); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
}
document.addEventListener('DOMContentLoaded', init);
