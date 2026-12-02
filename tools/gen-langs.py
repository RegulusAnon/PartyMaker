#!/usr/bin/env python3
"""Gera as páginas de idioma (en/, es/, fr/, ru/) a partir do index.html da raiz.

O index.html da raiz (português) é a fonte única. Depois de alterá-lo, rode:

    python3 tools/gen-langs.py

Cada página gerada usa os mesmos style.css, script.js e vendor/ da raiz (../),
só muda o idioma da interface e os textos fixos do HTML. O GitHub Actions
confere se as páginas estão atualizadas.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

LANGS = {
    'en': {
        'html_lang': 'en',
        'title': 'Party Maker — political party infobox editor',
        'desc': 'Wikipedia-style political party infobox editor with live preview and PNG, wikitext, HTML and JSON export.',
        'noscript': 'Party Maker needs JavaScript enabled.',
        'aria': {'Ações': 'Actions', 'Desfazer': 'Undo', 'Refazer': 'Redo', 'Tema claro/escuro': 'Light/dark theme',
                 'Painéis': 'Panels', 'Pré-visualização': 'Preview', 'Modo de visualização': 'View mode', 'Idioma': 'Language'},
    },
    'es': {
        'html_lang': 'es',
        'title': 'Party Maker — editor de fichas de partidos políticos',
        'desc': 'Editor de fichas de partidos políticos al estilo de Wikipedia, con vista previa en vivo y exportación a PNG, wikitexto, HTML y JSON.',
        'noscript': 'Party Maker necesita JavaScript activado.',
        'aria': {'Ações': 'Acciones', 'Desfazer': 'Deshacer', 'Refazer': 'Rehacer', 'Tema claro/escuro': 'Tema claro/oscuro',
                 'Painéis': 'Paneles', 'Pré-visualização': 'Vista previa', 'Modo de visualização': 'Modo de vista', 'Idioma': 'Idioma'},
    },
    'fr': {
        'html_lang': 'fr',
        'title': 'Party Maker — éditeur d’infobox de parti politique',
        'desc': 'Éditeur d’infobox de parti politique au style de Wikipédia, avec aperçu en direct et export PNG, wikicode, HTML et JSON.',
        'noscript': 'Party Maker nécessite JavaScript.',
        'aria': {'Ações': 'Actions', 'Desfazer': 'Annuler', 'Refazer': 'Rétablir', 'Tema claro/escuro': 'Thème clair/sombre',
                 'Painéis': 'Panneaux', 'Pré-visualização': 'Aperçu', 'Modo de visualização': 'Mode d’affichage', 'Idioma': 'Langue'},
    },
    'ru': {
        'html_lang': 'ru',
        'title': 'Party Maker — редактор карточки политической партии',
        'desc': 'Редактор карточек политических партий в стиле Википедии: просмотр в реальном времени, экспорт в PNG, викитекст, HTML и JSON.',
        'noscript': 'Для работы Party Maker нужен JavaScript.',
        'aria': {'Ações': 'Действия', 'Desfazer': 'Отменить', 'Refazer': 'Повторить', 'Tema claro/escuro': 'Светлая/тёмная тема',
                 'Painéis': 'Панели', 'Pré-visualização': 'Просмотр', 'Modo de visualização': 'Режим просмотра', 'Idioma': 'Язык'},
    },
}

PT_TITLE = 'Party Maker — editor de infobox de partido político'
PT_DESC = 'Editor de infoboxes de partidos políticos no estilo enciclopédico, com pré-visualização ao vivo e exportação PNG, wikitext, HTML e JSON.'
PT_NOSCRIPT = 'O Party Maker precisa de JavaScript ativado.'


def build(src: str, code: str, d: dict) -> str:
    out = src
    for a, b in [
        ('<html lang="pt-BR" data-pm-lang="pt" data-pm-root="">',
         f'<html lang="{d["html_lang"]}" data-pm-lang="{code}" data-pm-root="../">'),
        (f'<title>{PT_TITLE}</title>', f'<title>{d["title"]}</title>'),
        (f'content="{PT_DESC}"', f'content="{d["desc"]}"'),
        (PT_NOSCRIPT, d['noscript']),
        ('href="style.css"', 'href="../style.css"'),
        ('src="vendor/', 'src="../vendor/'),
        ('src="script.js"', 'src="../script.js"'),
    ]:
        if a not in out:
            sys.exit(f'[{code}] trecho não encontrado no index.html: {a[:60]}')
        out = out.replace(a, b)
    for pt, tr in d['aria'].items():
        out = out.replace(f'aria-label="{pt}"', f'aria-label="{tr}"').replace(f'>{pt}</label>', f'>{tr}</label>')
    note = f'<!-- Gerado por tools/gen-langs.py a partir de ../index.html. Não edite à mão. -->\n'
    return out.replace('<head>\n', '<head>\n' + note, 1)


def main() -> None:
    check = '--check' in sys.argv
    src = (ROOT / 'index.html').read_text(encoding='utf-8')
    stale = []
    for code, d in LANGS.items():
        page = build(src, code, d)
        path = ROOT / code / 'index.html'
        if check:
            if not path.exists() or path.read_text(encoding='utf-8') != page:
                stale.append(str(path.relative_to(ROOT)))
        else:
            path.parent.mkdir(exist_ok=True)
            path.write_text(page, encoding='utf-8')
            print('ok', path.relative_to(ROOT))
    if stale:
        sys.exit('Desatualizadas (rode python3 tools/gen-langs.py): ' + ', '.join(stale))


if __name__ == '__main__':
    main()
